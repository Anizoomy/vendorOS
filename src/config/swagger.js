// src/config/swagger.js
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi    = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'VendorOS API',
      version: '1.0.0',
      description: 'Backend API documentation for VendorOS — vendor management platform built for Nigerian vendors.',
    },
    servers: [
      {
        url: 'http://localhost:3000/api/v1',
        description: 'Development server',
      },
      {
        url: 'https://your-render-url.onrender.com/api/v1',
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token. Example: Bearer eyJhbGci...',
        },
      },
    },
  },
  // Path to files with swagger comments
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

function setupSwagger(app) {
  // Swagger UI at /api-docs
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'VendorOS API Docs',
      customCss: '.swagger-ui .topbar { background-color: #0A0A08; }',
    })
  );

  // Raw JSON spec at /api-docs.json (useful for importing into Postman)
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  console.log('Swagger docs available at http://localhost:3000/api-docs');
}

module.exports = setupSwagger;