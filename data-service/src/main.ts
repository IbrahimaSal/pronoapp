import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // CORS (allow mobile + web clients)
  app.enableCors({ origin: '*' });

  // Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('PronoApp Data Service')
    .setDescription('Live sports data API — fixtures, competitions, live scores')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/v1/docs', app, document);

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  Logger.log(`Data service running on http://localhost:${port}/api/v1`);
  Logger.log(`Swagger: http://localhost:${port}/api/v1/docs`);
}

bootstrap();
