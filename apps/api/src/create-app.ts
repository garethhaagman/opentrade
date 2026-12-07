import { type INestApplication, ValidationPipe } from "@nestjs/common";
import { NestFactory, Reflector } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter.js";
import { PermissionsGuard } from "./common/guards/permissions.guard.js";
import { SessionGuard } from "./common/guards/session.guard.js";
import { ResponseEnvelopeInterceptor } from "./common/interceptors/response-envelope.interceptor.js";
import { AbilityFactory } from "./permissions/ability.factory.js";

/**
 * Builds the single app instance, with every global registered exactly once
 * here: nothing feature-specific wires an interceptor/guard/filter itself.
 * See plan/standards/api/README.md and the api-design skill's "Observability,
 * automatic, do not re-wire" section.
 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );

  const reflector = app.get(Reflector);
  const abilityFactory = app.get(AbilityFactory);

  app.useGlobalGuards(new SessionGuard(reflector), new PermissionsGuard(reflector, abilityFactory));
  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
  app.useGlobalFilters(new ApiExceptionFilter());

  app.enableCors();

  return app;
}
