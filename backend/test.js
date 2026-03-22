// test.js
const express = require('express');
const app = express();

// Выведи все зарегистрированные маршруты
function listRoutes(app) {
  console.log('📋 Зарегистрированные маршруты:');
  console.log('----------------------------');
  
  app._router.stack.forEach((middleware) => {
    if (middleware.route) {
      // Прямые маршруты
      const methods = Object.keys(middleware.route.methods).join(', ').toUpperCase();
      console.log(`${methods} ${middleware.route.path}`);
    } else if (middleware.name === 'router') {
      // Маршруты из роутеров
      middleware.handle.stack.forEach((handler) => {
        if (handler.route) {
          const path = handler.route.path;
          const methods = Object.keys(handler.route.methods).join(', ').toUpperCase();
          const basePath = middleware.regexp.source
            .replace('\\/?(?=\\/|$)', '')
            .replace(/\\\//g, '/')
            .replace(/\^/g, '')
            .replace(/\?/g, '');
          console.log(`${methods} ${basePath}${path}`);
        }
      });
    }
  });
}

// Загрузи твой app.js
require('./app');