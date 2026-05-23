---
name: webapp-testing
description: Provides guidance for testing web applications, including unit tests, integration tests, end-to-end tests, and performance testing. Invoke when user asks about testing web applications or implementing test strategies.
---

# Web Application Testing

This skill provides comprehensive guidance for testing web applications, covering various testing types and strategies.

## Testing Types

### 1. Unit Testing
- **Purpose**: Test individual components or functions in isolation
- **Tools**: Jest, Mocha, Chai, pytest, JUnit
- **Best Practices**: 
  - Test one function at a time
  - Mock dependencies
  - Use descriptive test names
  - Test edge cases

### 2. Integration Testing
- **Purpose**: Test interactions between multiple components
- **Tools**: Jest with React Testing Library, pytest, Cypress
- **Best Practices**:
  - Test component interactions
  - Test API integrations
  - Use realistic test data

### 3. End-to-End (E2E) Testing
- **Purpose**: Test the entire application flow from user perspective
- **Tools**: Cypress, Playwright, Selenium
- **Best Practices**:
  - Test critical user journeys
  - Use realistic test data
  - Keep tests maintainable
  - Run tests in CI/CD

### 4. Performance Testing
- **Purpose**: Test application performance under load
- **Tools**: Lighthouse, WebPageTest, JMeter, LoadRunner
- **Best Practices**:
  - Test with realistic load
  - Monitor key metrics
  - Identify performance bottlenecks

### 5. Accessibility Testing
- **Purpose**: Test application accessibility
- **Tools**: axe-core, Lighthouse, WAVE
- **Best Practices**:
  - Test keyboard navigation
  - Test screen reader compatibility
  - Check color contrast
  - Follow WCAG guidelines

## Testing Strategy

### 1. Test Pyramid
- **Bottom**: Unit tests (most numerous)
- **Middle**: Integration tests (medium number)
- **Top**: E2E tests (fewest)

### 2. Continuous Integration
- **Automated tests** - Run tests automatically on code changes
- **Test coverage** - Track test coverage metrics
- **Failure threshold** - Set minimum test coverage requirements

### 3. Testing Environments
- **Development** - Local testing
- **Staging** - Pre-production testing
- **Production** - Monitoring and synthetic tests

## Implementation Examples

### React Component Test (Jest + React Testing Library)

```javascript
import { render, screen, fireEvent } from '@testing-library/react';
import Button from './Button';

describe('Button Component', () => {
  test('renders button with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  test('calls onClick handler when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### API Test (Jest + Supertest)

```javascript
const request = require('supertest');
const app = require('./app');

describe('API Tests', () => {
  test('GET /api/users returns 200', async () => {
    const response = await request(app).get('/api/users');
    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  test('POST /api/users creates a user', async () => {
    const response = await request(app)
      .post('/api/users')
      .send({ name: 'John Doe', email: 'john@example.com' });
    expect(response.statusCode).toBe(201);
    expect(response.body.name).toBe('John Doe');
  });
});
```

### E2E Test (Cypress)

```javascript
describe('User Authentication', () => {
  it('should log in successfully', () => {
    cy.visit('/login');
    cy.get('input[name="email"]').type('user@example.com');
    cy.get('input[name="password"]').type('password123');
    cy.get('button[type="submit"]').click();
    cy.url().should('include', '/dashboard');
    cy.contains('Welcome, User').should('be.visible');
  });

  it('should show error for invalid credentials', () => {
    cy.visit('/login');
    cy.get('input[name="email"]').type('invalid@example.com');
    cy.get('input[name="password"]').type('wrongpassword');
    cy.get('button[type="submit"]').click();
    cy.contains('Invalid credentials').should('be.visible');
  });
});
```

## Testing Tools Comparison

| Tool | Type | Pros | Cons |
|------|------|------|------|
| Jest | Unit/Integration | Fast, built-in mocking, good for React | Can be slow for large test suites |
| Cypress | E2E | Easy to use, good debugging | Slower than unit tests |
| Playwright | E2E | Fast, cross-browser support | Steeper learning curve |
| Selenium | E2E | Cross-browser support, mature | Complex setup, slower |
| Lighthouse | Performance | Free, comprehensive | Limited customization |
| axe-core | Accessibility | Easy to integrate, comprehensive | False positives possible |

## Best Practices

### 1. Test Organization
- **Folder structure** - Organize tests by feature or component
- **Naming convention** - Use consistent naming for test files
- **Test descriptions** - Write clear, descriptive test names

### 2. Test Writing
- **Arrange-Act-Assert** - Follow this pattern for test structure
- **Isolation** - Tests should be independent of each other
- **Speed** - Keep tests fast to encourage frequent running
- **Readability** - Write tests that are easy to understand

### 3. Test Maintenance
- **Refactor tests** - Keep tests up-to-date with code changes
- **Remove flaky tests** - Fix or remove tests that fail intermittently
- **Update test data** - Keep test data relevant

### 4. CI/CD Integration
- **Automated testing** - Run tests on every commit
- **Test coverage** - Track and improve test coverage
- **Parallel testing** - Run tests in parallel to save time

## Troubleshooting

### Common Issues
- **Flaky tests** - Tests that fail intermittently
- **Slow tests** - Tests that take too long to run
- **Test coverage gaps** - Areas of code not covered by tests
- **Test maintenance overhead** - Tests that require frequent updates

### Solutions
- **Identify flaky tests** - Use tools to detect and fix flaky tests
- **Optimize test speed** - Use mocking, parallelization, and selective testing
- **Increase coverage** - Add tests for uncovered areas
- **Improve test design** - Write more maintainable tests

This skill provides comprehensive guidance for implementing effective testing strategies for web applications.
