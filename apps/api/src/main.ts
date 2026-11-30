import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Universal CMS API')
    .setDescription('CMS Core REST API — admin + public')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/v1/docs', app, document);
  // Also expose raw OpenAPI JSON at /api/v1/openapi.json
  app.getHttpAdapter().get('/api/v1/openapi.json', (_req, res) => {
    res.json(document);
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`CMS API listening on http://localhost:${port}/api/v1`);
  console.log(`Swagger UI: http://localhost:${port}/api/v1/docs`);
}

bootstrap();
