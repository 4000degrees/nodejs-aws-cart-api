import * as cdk from 'aws-cdk-lib';
import {
  aws_apigateway as apigateway,
  aws_secretsmanager as secretsmanager,
} from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as rds from 'aws-cdk-lib/aws-rds';
import { Construct } from 'constructs';
import * as dotenv from 'dotenv';
import { join } from 'path';
import { COMMON_LAMBDA_OPTIONS, DEFAULT_API_OPTIONS } from '../constants';

dotenv.config();

export class DatabaseStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const dbCredentialsSecret = new secretsmanager.Secret(
      this,
      'DatabaseCredentials',
      {
        secretName: 'PostgresCredentials',
        generateSecretString: {
          secretStringTemplate: JSON.stringify({ username: 'webmaster' }),
          excludePunctuation: true,
          includeSpace: false,
          generateStringKey: 'password',
        },
      },
    );

    const vpc = ec2.Vpc.fromLookup(this, 'DefaultVpc', { isDefault: true });

    const dbInstance = new rds.DatabaseInstance(this, 'PostgresInstance', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_16,
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.BURSTABLE3,
        ec2.InstanceSize.MICRO,
      ),
      vpc,
      credentials: rds.Credentials.fromSecret(dbCredentialsSecret),
      databaseName: 'CartDatabase',
      allocatedStorage: 20,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      publiclyAccessible: true,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
    });

    const nestEntryLambda = new lambdaNodejs.NodejsFunction(
      this,
      'nest-entry-handler',
      {
        ...COMMON_LAMBDA_OPTIONS,
        code: lambda.Code.fromAsset(join(__dirname, '../../dist')),
        handler: 'nest-entry-handler.main',
        timeout: cdk.Duration.seconds(30),
        environment: {
          DB_HOST: dbInstance.instanceEndpoint.hostname,
          DB_PORT: dbInstance.instanceEndpoint.port.toString(),
          DB_NAME: 'CartDatabase',
          DB_USERNAME: dbCredentialsSecret
            .secretValueFromJson('username')
            .unsafeUnwrap()
            .toString(),
          DB_PASSWORD: dbCredentialsSecret
            .secretValueFromJson('password')
            .unsafeUnwrap()
            .toString(),
        },
        vpc,
        vpcSubnets: {
          subnetType: ec2.SubnetType.PUBLIC,
        },
        allowPublicSubnet: true,
        securityGroups: [dbInstance.connections.securityGroups[0]],
      },
    );

    dbInstance.connections.allowDefaultPortFrom(nestEntryLambda);
    dbCredentialsSecret.grantRead(nestEntryLambda);

    const api = new apigateway.RestApi(this, 'NestApi', {
      ...DEFAULT_API_OPTIONS,
      restApiName: 'Nest Service',
      description: 'This service serves a Nest.js application.',
    });

    const nestEntryIntegration = new apigateway.LambdaIntegration(
      nestEntryLambda,
    );

    api.root.addProxy({
      defaultIntegration: nestEntryIntegration,
      anyMethod: true,
    });

    new cdk.CfnOutput(this, 'NestInstanceEndpoint', {
      value: dbInstance.dbInstanceEndpointAddress,
    });

    new cdk.CfnOutput(this, 'NestCredentialsSecretArn', {
      value: dbCredentialsSecret.secretArn,
      exportName: 'NestCredentialsSecretArn',
    });
  }
}
