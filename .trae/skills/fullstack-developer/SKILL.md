---
name: fullstack-developer
description: Expert guidance for fullstack web development, covering frontend, backend, database, and deployment. Use this skill when user asks to build fullstack applications, set up project structure, or implement end-to-end features.
---

# Fullstack Developer

This skill provides comprehensive guidance for fullstack web development, covering frontend, backend, database, and deployment aspects of web applications.

## Core Technologies

### Frontend
- **Frameworks**: React, Vue, Angular, Svelte
- **Libraries**: Redux, MobX, React Query, Axios
- **Styling**: CSS, Sass, Tailwind CSS, Styled Components
- **Build Tools**: Webpack, Vite, Rollup
- **Testing**: Jest, React Testing Library, Cypress

### Backend
- **Languages**: Node.js, Python, Ruby, PHP, Java
- **Frameworks**: Express, Nest.js, Django, Flask, Ruby on Rails, Laravel, Spring Boot
- **API Design**: RESTful APIs, GraphQL, gRPC
- **Authentication**: JWT, OAuth, Passport.js
- **Testing**: Mocha, Chai, pytest, RSpec

### Database
- **SQL**: MySQL, PostgreSQL, SQLite
- **NoSQL**: MongoDB, Redis, Cassandra
- **ORMs**: Sequelize, Prisma, TypeORM, Mongoose, SQLAlchemy
- **Database Design**: Normalization, Indexing, Query Optimization

### Deployment & DevOps
- **Cloud Providers**: AWS, Azure, Google Cloud, Heroku, Vercel
- **CI/CD**: GitHub Actions, Jenkins, CircleCI, GitLab CI
- **Containerization**: Docker, Kubernetes
- **Infrastructure as Code**: Terraform, CloudFormation
- **Monitoring**: Prometheus, Grafana, New Relic

## Project Setup

### React + Node.js + PostgreSQL

```bash
# Create frontend
npx create-vite@latest frontend --template react

# Create backend
mkdir backend
cd backend
npm init -y
npm install express pg sequelize cors dotenv

# Set up database
createdb myapp
```

### Django + React

```bash
# Create backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install django djangorestframework
python manage.py startproject backend

# Create frontend
npx create-vite@latest frontend --template react
```

## Architecture Patterns

### Monolith
- **Pros**: Simpler deployment, easier to understand
- **Cons**: Scaling can be challenging, tight coupling

### Microservices
- **Pros**: Independent scaling, technology diversity
- **Cons**: Complex deployment, distributed system challenges

### Serverless
- **Pros**: Automatic scaling, pay-per-use
- **Cons**: Cold starts, vendor lock-in

## Best Practices

### Code Quality
- Follow language-specific style guides
- Use linters and formatters
- Write comprehensive tests
- Document code properly

### Security
- Use HTTPS
- Implement proper authentication and authorization
- Sanitize user input
- Use parameterized queries
- Keep dependencies updated

### Performance
- Optimize database queries
- Implement caching
- Use CDN for static assets
- Minify and compress files
- Implement lazy loading

### Scalability
- Use horizontal scaling
- Implement load balancing
- Use caching strategies
- Optimize database performance

## Common Features Implementation

### User Authentication

**Frontend (React)**: 
```jsx
import { useState } from 'react';
import axios from 'axios';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      localStorage.setItem('token', response.data.token);
      // Redirect to dashboard
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">Login</button>
    </form>
  );
}
```

**Backend (Express)**: 
```javascript
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });
    
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
```

### CRUD Operations

**Backend (Express)**: 
```javascript
const express = require('express');
const Product = require('../models/Product');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all products
router.get('/', async (req, res) => {
  try {
    const products = await Product.findAll();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create product
router.post('/', auth, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update product
router.put('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    await product.update(req.body);
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete product
router.delete('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    await product.destroy();
    res.json({ message: 'Product deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
```

## Deployment Strategies

### Vercel (Frontend)
1. Connect your GitHub repository
2. Configure build settings
3. Deploy automatically on push

### Heroku (Backend)
1. Install Heroku CLI
2. Create Heroku app
3. Push code to Heroku
4. Set up environment variables

### Docker
```dockerfile
# Frontend
FROM node:14-alpine as frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Backend
FROM node:14-alpine as backend
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install
COPY backend/ ./

# Final image
FROM node:14-alpine
WORKDIR /app
COPY --from=frontend /app/frontend/build /app/frontend
COPY --from=backend /app/backend /app/backend

EXPOSE 3000
CMD ["node", "backend/server.js"]
```

## Troubleshooting

### Common Issues
- **CORS errors**: Configure CORS middleware
- **Database connection issues**: Check connection string and credentials
- **Deployment failures**: Check build logs and environment variables
- **Performance issues**: Use profiling tools and optimize code

### Debugging Tips
- Use logging for backend issues
- Use browser dev tools for frontend issues
- Use database tools for database issues
- Use monitoring tools for production issues

This skill provides comprehensive guidance for building, deploying, and maintaining fullstack web applications.
