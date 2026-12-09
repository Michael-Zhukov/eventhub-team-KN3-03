import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  Req,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../common/authz/roles.guard";
import { Roles } from "../common/authz/roles.decorator";
import { CreateEventRequestDto } from "./catalog.dto";
import { CatalogService } from "./catalog.service";
type AuthRequest = {
  user: {
    sub: string;
    role: "USER" | "ORGANIZER" | "ADMIN";
  };
};

@Controller("organizer/events")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ORGANIZER", "ADMIN")
export class OrganizerController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    return this.catalogService.listOrganizerEvents(req.user);
  }

  @Post()
  @HttpCode(201)
  async create(@Body() body: CreateEventRequestDto, @Req() req: AuthRequest) {
    return this.catalogService.createOrganizerEvent(req.user, body);
  }

  @Patch(":eventId")
  @HttpCode(200)
  async update(@Param("eventId") eventId: string, @Req() req: AuthRequest, @Body() body: Record<string, unknown>) {
    return this.catalogService.updateOrganizerEvent(eventId, req.user, body);
  }
}
