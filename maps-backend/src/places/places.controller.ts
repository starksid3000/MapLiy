/* eslint-disable prettier/prettier */
import { Controller, Get, Query, Post, Body, Delete, Param } from '@nestjs/common';
import { PlacesService, NearbyPlace } from './places.service';

@Controller('places')
export class PlacesController {
    constructor(private readonly placesService: PlacesService) { }

    /**
     * GET /places
     */
    @Get()
    async getAll() {
        return this.placesService.findAll();
    }


    /**
     * GET /places/nearby?latitude=..&longitude=..&radius=..
     */
    @Get('nearby')
    async getNearby(
        //http://localhost:3000/places/nearby?latitude=51.5074&longitude=-0.1278&radius=5000
        @Query('latitude') latitude: string,
        @Query('longitude') longitude: string,
        @Query('radius') radius?: string,
    ): Promise<NearbyPlace[]> {
        return this.placesService.findNearbyPlaces(
            parseFloat(latitude),
            parseFloat(longitude),
            radius ? parseFloat(radius) : 5000,
        );
    }

    /**
     * GET /places/all
     */
    @Get('viewport')
    async getViewportPlaces(
        @Query('swLat') swLat: string,
        @Query('swLng') swLng: string,
        @Query('neLat') neLat: string,
        @Query('neLng') neLng: string,
        @Query('userLat') userLat: string,
        @Query('userLng') userLng: string,
    ) {
        return this.placesService.findPlacesInViewport(
            parseFloat(swLat),
            parseFloat(swLng),
            parseFloat(neLat),
            parseFloat(neLng),
            parseFloat(userLat),
            parseFloat(userLng),
        );
    }

    /**
     * GET /places/search?q=..&businessNature=..
     * Case-insensitive search with optional business nature filter
     */
    @Get('search')
    async searchPlaces(
        @Query('q') query: string,
        @Query('businessNature') businessNature?: string,
    ) {
        if (!query || query.trim() === '') {
            return [];
        }
        return this.placesService.searchPlaces(query, businessNature);
    }

    /**
     * GET /places/business-natures
     * Returns a list of distinct business nature values
     */
    @Get('business-natures')
    async getBusinessNatures() {
        return this.placesService.getDistinctBusinessNatures();
    }

    //POST /places/backfill-natures
    @Post('backfill-natures')
    async backfillNatures() {
        return this.placesService.backfillBusinessNatures();
    }

    // POST /places
    @Post()
    async createPlace(
        @Body('name') name: string,
        @Body('latitude') latitude: number,
        @Body('longitude') longitude: number,
        @Body('businessNature') businessNature?: string,
        @Body('rating') rating?: number,
        @Body('imageUrl') imageUrl?: string,
    ) {
        return this.placesService.createPlace(
            name,
            latitude,
            longitude,
            businessNature,
            rating,
            imageUrl,
        );
    }

    // Add this inside the class
    @Delete(':id')
    async deletePlace(@Param('id') id: string) {
        return this.placesService.deletePlace(id);
    }
}