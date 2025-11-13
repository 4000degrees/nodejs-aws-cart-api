import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import 'reflect-metadata';
import serverless, { Handler } from 'serverless-http';
import { AppModule } from './app.module';

async function bootstrap(): Promise<Handler> {
  const expressApp = express();
  const app = await NestFactory.create(
    AppModule,
    new ExpressAdapter(expressApp),
  );
  app.enableCors();
  await app.init();
  return serverless(expressApp);
}

let server: Handler;

export const main = async (event: Object, context: Object) => {
  server ??= await bootstrap();
  return server(event, context);
};
