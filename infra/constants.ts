import { Duration } from 'aws-cdk-lib';
import { IntegrationResponse, RestApiProps } from 'aws-cdk-lib/aws-apigateway';
import { FunctionProps, Runtime } from 'aws-cdk-lib/aws-lambda';

export const REGION = 'eu-central-1';

export const COMMON_LAMBDA_OPTIONS = {
  runtime: Runtime.NODEJS_20_X,
  memorySize: 1024,
  timeout: Duration.seconds(5),
} satisfies Partial<FunctionProps>;

export const DEFAULT_INTEGRATION_RESPONSES: Array<IntegrationResponse> = [
  {
    statusCode: '200',
    responseParameters: {
      'method.response.header.Access-Control-Allow-Origin': "'*'",
    },
  },
];

export const DEFAULT_API_OPTIONS = {
  defaultCorsPreflightOptions: {
    allowOrigins: ['https://d2xg96j1hts8aj.cloudfront.net'],
    allowMethods: ['GET'],
  },
  defaultMethodOptions: {
    methodResponses: [
      {
        statusCode: '200',
        responseParameters: {
          'method.response.header.Access-Control-Allow-Origin': true,
        },
      },
    ],
  },
} satisfies Partial<RestApiProps>;
