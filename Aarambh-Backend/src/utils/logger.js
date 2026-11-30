import winston from 'winston';
// CloudWatch logging disabled for now — re-enable when real AWS credentials are set.
// import WinstonCloudWatch from 'winston-cloudwatch';

const transports = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.colorize(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
        return `[${timestamp}] [${level}]: ${message} ${metaStr}`;
      })
    ),
  }),
];

// ---------------------------------------------------------------------------
// CloudWatch log streaming is disabled for now. The placeholder AWS credentials
// caused UnrecognizedClientException on the background PutLogEvents flush.
// To re-enable: restore the `winston-cloudwatch` import above, set real AWS
// credentials in .env, and uncomment the block below.
// ---------------------------------------------------------------------------
// if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
//   try {
//     const cloudWatchTransport = new WinstonCloudWatch({
//       logGroupName: process.env.AWS_CLOUDWATCH_LOG_GROUP || '/aws/aarambh-backend/api-logs',
//       logStreamName: `${process.env.NODE_ENV || 'development'}-${new Date().toISOString().split('T')[0]}`,
//       awsRegion: process.env.AWS_REGION || 'ap-south-1',
//       awsOptions: {
//         credentials: {
//           accessKeyId: process.env.AWS_ACCESS_KEY_ID,
//           secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
//         },
//       },
//       jsonMessage: true,
//     });
//     cloudWatchTransport.on('error', (err) => {
//       console.warn('[CloudWatch Logger Warning]: transport error:', err.message);
//     });
//     transports.push(cloudWatchTransport);
//     console.log('[CloudWatch Logger] Stream transport attached to AWS CloudWatch');
//   } catch (err) {
//     console.warn('[CloudWatch Logger Warning]: Could not initialize CloudWatch transport:', err.message);
//   }
// }

export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.json()
  ),
  transports,
});
