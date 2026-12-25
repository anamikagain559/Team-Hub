import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import httpStatus from 'http-status';

import router from './app/routes';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './app/docs/swagger';

const app: Application = express();

app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

app.use(cookieParser());

// parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api/v1', router);

app.get('/', (req: Request, res: Response) => {
  res.send({
    Message: "Collaborative Team Hub Server is running..."
  });
});

// global error handler
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error(
    `[Error] ${new Date().toISOString()} ${err.name || 'Error'}: ${err.message || 'Unknown error'}`
  );

  let statusCode = err.status || err.statusCode || httpStatus.INTERNAL_SERVER_ERROR;
  let message = err.message || 'Something went wrong! Please try again.';
  const errCode = err.code || err.errorCode;
  const rawMsg = String(err.message || '');

  // 1. Zod validation errors
  if (err.name === 'ZodError' || (err.issues && Array.isArray(err.issues))) {
    statusCode = httpStatus.BAD_REQUEST;
    message = err.issues
      .map((issue: any) => {
        const field = issue.path?.[issue.path.length - 1];
        return field ? `${field}: ${issue.message}` : issue.message;
      })
      .join('. ');
  }
  // 2. Prisma / Database connectivity & query errors (never expose raw file paths or DB hostnames)
  else if (
    err.name === 'PrismaClientInitializationError' ||
    errCode === 'P1001' ||
    errCode === 'P1002' ||
    errCode === 'P1008' ||
    errCode === 'P1017' ||
    rawMsg.includes("Can't reach database server") ||
    rawMsg.includes('Server has closed the connection')
  ) {
    statusCode = httpStatus.SERVICE_UNAVAILABLE;
    message = 'Unable to connect to the database right now. Please check your internet/database server and try again in a moment.';
  } else if (
    err.name === 'PrismaClientKnownRequestError' ||
    err.name === 'PrismaClientValidationError' ||
    err.name === 'PrismaClientUnknownRequestError' ||
    err.name === 'PrismaClientRustPanicError' ||
    rawMsg.toLowerCase().includes('prisma')
  ) {
    statusCode = httpStatus.BAD_REQUEST;
    if (errCode === 'P2002') {
      message = 'An account or record with this information already exists.';
    } else if (errCode === 'P2003') {
      message = 'This action cannot be completed because it references a missing or linked record.';
    } else if (errCode === 'P2021') {
      message = 'Database schema is out of sync. Please run database sync (prisma db push).';
    } else if (errCode === 'P2025') {
      message = 'The requested record could not be found or was already removed.';
    } else if (errCode === 'P2028') {
      message = 'The request took too long to process. Please try again.';
    } else {
      statusCode = httpStatus.INTERNAL_SERVER_ERROR;
      message = 'A database error occurred while processing your request. Please try again.';
    }
  }
  // 3. JWT / Auth errors
  else if (err.name === 'TokenExpiredError') {
    statusCode = httpStatus.UNAUTHORIZED;
    message = 'Your session has expired. Please log in again.';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = httpStatus.UNAUTHORIZED;
    message = 'Invalid authentication token. Please log in again.';
  }
  // 4. Multer / File Upload errors
  else if (err.name === 'MulterError') {
    statusCode = httpStatus.BAD_REQUEST;
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'File is too large. Maximum allowed size is 10MB.'
      : 'File upload failed. Please check the file and try again.';
  }
  // 5. Cloudinary / external upload errors
  else if (rawMsg.toLowerCase().includes('invalid api key') || rawMsg.toLowerCase().includes('cloudinary')) {
    statusCode = httpStatus.BAD_GATEWAY;
    message = 'Media upload service configuration error. Please check Cloudinary API credentials.';
  }
  // 6. Plain domain errors thrown by services/middleware (no explicit status yet)
  else if (!err.status && !err.statusCode && err instanceof Error) {
    const lower = rawMsg.toLowerCase();
    if (
      lower.includes('password does not match') ||
      lower.includes('user does not exist') ||
      lower.includes('invalid credentials')
    ) {
      statusCode = httpStatus.BAD_REQUEST;
    } else if (
      lower.includes('not authorized') ||
      lower.includes('unauthorized') ||
      lower.includes('invalid token')
    ) {
      statusCode = httpStatus.UNAUTHORIZED;
    } else if (
      lower.startsWith('forbidden') ||
      lower.includes('not a member') ||
      lower.includes('do not have access') ||
      lower.includes('only workspace admin')
    ) {
      statusCode = httpStatus.FORBIDDEN;
    } else if (lower.includes('not found')) {
      statusCode = httpStatus.NOT_FOUND;
    } else if (
      lower.includes('already exists') ||
      lower.includes('already been accepted') ||
      lower.includes('already a member') ||
      lower.includes('already in use')
    ) {
      statusCode = httpStatus.CONFLICT;
    } else if (
      lower.includes('required') ||
      lower.includes('is missing') ||
      lower.includes('invalid')
    ) {
      statusCode = httpStatus.BAD_REQUEST;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorMessages: [{
      path: '',
      message,
    }],
  });
});

// handle not found
app.use((req: Request, res: Response, next: any) => {
  res.status(httpStatus.NOT_FOUND).json({
    success: false,
    message: 'API NOT FOUND!',
    errorDetails: {
      path: req.originalUrl,
      message: 'Your requested path is not found!'
    }
  });
});

export default app;
module.exports = app;
// Force Vercel rebuild 1
