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

  return this.prisma.$executeRaw`
    INSERT INTO "Place"
      (id, name, location, address, "businessNature", rating, "imageUrl", "createdAt", "updatedAt")
    VALUES
      (
        gen_random_uuid(),
        ${name},
        ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
        ${address},
        ${businessNature},
        ${rating},
        ${imageUrl},
        NOW(),
        NOW()
      )
    RETURNING *
  `;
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