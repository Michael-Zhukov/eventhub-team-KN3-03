import { Controller, Get, Inject, Param, Query } from "@nestjs/common";

import { CatalogService } from "./catalog.service";

import { EventIdParamDto, ListEventsQueryDto } from "./catalog.dto";

@Controller("events")
export class CatalogController {
  constructor(
    @Inject(CatalogService)
    private readonly catalog: CatalogService,
  ) {}

  @Get()
  list(
    @Query() query: ListEventsQueryDto,
  ): ReturnType<CatalogService["list"]> {
    return this.catalog.list(query);
  }

  @Get(":eventId/seats")
  seatMap(@Param() params: EventIdParamDto) {
    return this.catalog.seatMap(params.eventId);
  }

  @Get(":eventId")
  getOne(@Param() params: EventIdParamDto) {
    return this.catalog.getOne(params.eventId);
  }
}
