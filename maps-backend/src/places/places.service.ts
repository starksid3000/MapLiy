/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable prettier/prettier */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';

export interface NearbyPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distance: number;

  address?: string;
  businessNature?: string;
  rating?: number;
  imageUrl?: string;
}

@Injectable()
export class PlacesService {
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Create a place with latitude and longitude
   */
  async createPlace(
    name: string,
    latitude: number,
    longitude: number,
    businessNature?: string,
    rating?: number,
    imageUrl?: string,
  ) {

    const address = await this.getAddressFromCoordinates(latitude, longitude);

    // Auto-classify business nature if not provided
    const resolvedBusinessNature = businessNature || this.classifyBusinessNature(name);

    return this.prisma.$executeRaw`
    INSERT INTO "Place"
      (id, name, location, address, "businessNature", rating, "imageUrl", "createdAt", "updatedAt")
    VALUES
      (
        gen_random_uuid(),
        ${name},
        ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
        ${address},
        ${resolvedBusinessNature},
        ${rating},
        ${imageUrl},
        NOW(),
        NOW()
      )
    RETURNING *
  `;
    return address;
  }

  /**
   * Get all places (with lat/lng extracted)
   */
  async findAll() {
    const places = await this.prisma.$queryRaw`
      SELECT 
        id,
        name,
        ST_X(location::geometry) AS longitude,
        ST_Y(location::geometry) AS latitude,
        "createdAt"
      FROM "Place"
    `;
    return places;
  }

  /**
   * Find nearby places within a radius (meters)
   */
  async findNearbyPlaces(
    latitude: number,
    longitude: number,
    radius = 5000,
  ): Promise<NearbyPlace[]> {

    const places = await this.prisma.$queryRaw<NearbyPlace[]>`
    SELECT
      id,
      name,
      address,
      "businessNature",
      rating,
      "imageUrl",
      ST_X(location::geometry) AS longitude,
      ST_Y(location::geometry) AS latitude,
      ST_Distance(
        location,
        ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)
      ) AS distance
    FROM "Place"
    WHERE ST_DWithin(
      location,
      ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
      ${radius}
    )
    ORDER BY distance
  `;

    return places.map((p) => ({
      ...p,
      distance: Number(p.distance),
    }));
  }
  async findPlacesInViewport(
    swLat: number,
    swLng: number,
    neLat: number,
    neLng: number,
    userLat: number,
    userLng: number,
    limit = 100,
  ): Promise<NearbyPlace[]> {


    return this.prisma.$queryRaw<NearbyPlace[]>`
    SELECT
      id,
      name,
      address,
      "businessNature",
      rating,
      "imageUrl",
      ST_X(location::geometry) AS longitude,
      ST_Y(location::geometry) AS latitude,
      ST_Distance(
        location,
        ST_SetSRID(ST_MakePoint(${userLng}, ${userLat}), 4326)
      ) AS distance
    FROM "Place"
    WHERE location && ST_MakeEnvelope(
      ${swLng},
      ${swLat},
      ${neLng},
      ${neLat},
      4326
    )
    ORDER BY distance
    LIMIT ${limit}
  `;
  }
  async deletePlace(id: string) {
    const result = await this.prisma.$executeRaw`
      DELETE FROM "Place" WHERE id = ${id}
    `;
    if (result === 0) {
      throw new NotFoundException(`Place with ID ${id} not found`);
    }
    return { success: true };
  }

  /**
   * Backfill businessNature for all existing places that have null businessNature
   */
  async backfillBusinessNatures(): Promise<{ updated: number }> {
    const places = await this.prisma.$queryRaw<{ id: string; name: string }[]>`
      SELECT id, name FROM "Place"
      WHERE "businessNature" IS NULL
    `;

    let updated = 0;
    for (const place of places) {
      const nature = this.classifyBusinessNature(place.name);
      await this.prisma.$executeRaw`
        UPDATE "Place"
        SET "businessNature" = ${nature}, "updatedAt" = NOW()
        WHERE id = ${place.id}
      `;
      updated++;
    }

    return { updated };
  }

  /**
   * Search places by name (case-insensitive) with optional businessNature filter
   */
  async searchPlaces(query: string, businessNature?: string): Promise<NearbyPlace[]> {
    const searchPattern = `%${query}%`;

    if (businessNature) {
      return this.prisma.$queryRaw<NearbyPlace[]>`
        SELECT
          id,
          name,
          address,
          "businessNature",
          rating,
          "imageUrl",
          ST_X(location::geometry) AS longitude,
          ST_Y(location::geometry) AS latitude
        FROM "Place"
        WHERE name ILIKE ${searchPattern}
          AND "businessNature" = ${businessNature}
        ORDER BY name
        LIMIT 20
      `;
    }

    return this.prisma.$queryRaw<NearbyPlace[]>`
      SELECT
        id,
        name,
        address,
        "businessNature",
        rating,
        "imageUrl",
        ST_X(location::geometry) AS longitude,
        ST_Y(location::geometry) AS latitude
      FROM "Place"
      WHERE name ILIKE ${searchPattern}
      ORDER BY name
      LIMIT 20
    `;
  }

  /**
   * Get all distinct business nature values for filter dropdown
   */
  async getDistinctBusinessNatures(): Promise<string[]> {
    const results = await this.prisma.$queryRaw<{ businessNature: string }[]>`
      SELECT DISTINCT "businessNature"
      FROM "Place"
      WHERE "businessNature" IS NOT NULL AND "businessNature" != ''
      ORDER BY "businessNature"
    `;
    return results.map((r) => r.businessNature);
  }

  /**
   * Auto-classify business nature from business name using keyword matching
   */
  private classifyBusinessNature(name: string): string {
    const lowerName = name.toLowerCase();

    const categories: { keywords: string[]; nature: string }[] = [
      { keywords: ['restaurant', 'diner', 'eatery', 'bistro', 'grill', 'dhaba', 'food court'], nature: 'Restaurant' },
      { keywords: ['cafe', 'café', 'coffee', 'tea', 'bakery', 'juice', 'smoothie'], nature: 'Cafe & Bakery' },
      { keywords: ['hotel', 'resort', 'inn', 'motel', 'lodge', 'hostel', 'guest house', 'homestay'], nature: 'Hospitality' },
      { keywords: ['hospital', 'clinic', 'medical', 'health', 'pharmacy', 'diagnostic', 'lab', 'dental', 'eye'], nature: 'Healthcare' },
      { keywords: ['school', 'college', 'university', 'academy', 'institute', 'coaching', 'tuition', 'education'], nature: 'Education' },
      { keywords: ['bank', 'atm', 'finance', 'insurance', 'loan', 'credit', 'investment'], nature: 'Finance & Banking' },
      { keywords: ['shop', 'store', 'mart', 'market', 'mall', 'retail', 'boutique', 'emporium'], nature: 'Retail & Shopping' },
      { keywords: ['gym', 'fitness', 'yoga', 'spa', 'salon', 'beauty', 'parlour', 'parlor'], nature: 'Health & Wellness' },
      { keywords: ['garage', 'auto', 'car', 'bike', 'motor', 'vehicle', 'mechanic', 'service center'], nature: 'Automotive' },
      { keywords: ['temple', 'church', 'mosque', 'gurudwara', 'mandir', 'shrine'], nature: 'Religious Place' },
      { keywords: ['park', 'garden', 'playground', 'stadium', 'sports', 'arena', 'ground'], nature: 'Recreation & Sports' },
      { keywords: ['office', 'co-working', 'coworking', 'workspace', 'hub', 'tech park'], nature: 'Office & Workspace' },
      { keywords: ['petrol', 'gas station', 'fuel', 'cng', 'ev charging', 'petroleum'], nature: 'Fuel Station' },
      { keywords: ['library', 'book', 'stationery', 'print'], nature: 'Books & Stationery' },
      { keywords: ['cinema', 'theater', 'theatre', 'multiplex', 'entertainment', 'amusement'], nature: 'Entertainment' },
      { keywords: ['police', 'fire station', 'post office', 'court', 'government', 'municipal'], nature: 'Government & Public Services' },
    ];

    for (const category of categories) {
      for (const keyword of category.keywords) {
        if (lowerName.includes(keyword)) {
          return category.nature;
        }
      }
    }

    return 'General Business';
  }

  private async getAddressFromCoordinates(
    latitude: number,
    longitude: number,
  ): Promise<string | null> {
    try {
      const response = await axios.get(
        'https://nominatim.openstreetmap.org/reverse',
        {
          params: {
            format: 'json',
            lat: latitude,
            lon: longitude,
          },
          headers: {
            'User-Agent': 'MapLiy',
          },
        },
      );

      return response.data.display_name || null;
    } catch (error) {
      console.error('Reverse geocoding failed:', error.message);
      return null;
    }
  }
}