---
name: frontend-code-review
description: Performs comprehensive frontend code reviews, checking for best practices, performance issues, accessibility, security, and code quality. Invoke when user requests code review for frontend projects or when reviewing pull requests.
---

# Frontend Code Review

This skill provides comprehensive code review for frontend projects, focusing on best practices, performance, accessibility, security, and overall code quality.

## Review Areas

### 1. Code Quality & Best Practices
- **Consistent coding style** - Check for consistent indentation, naming conventions, and code structure
- **Readability** - Ensure code is easy to understand and well-documented
- **Modularity** - Verify proper component decomposition and separation of concerns
- **Reusability** - Identify opportunities for component and utility reuse
- **Error handling** - Check for proper error handling and fallback mechanisms

### 2. Performance
- **Bundle size** - Identify opportunities to reduce bundle size
- **Lazy loading** - Check for proper implementation of code splitting and lazy loading
- **Render optimization** - Review for unnecessary re-renders and performance bottlenecks
- **Network requests** - Analyze API calls and data fetching patterns
- **CSS optimization** - Check for efficient CSS selectors and styles

### 3. Accessibility (a11y)
- **Semantic HTML** - Verify proper use of HTML elements
- **ARIA attributes** - Check for appropriate ARIA attributes where needed
- **Keyboard navigation** - Ensure all functionality is accessible via keyboard
- **Screen reader support** - Verify compatibility with screen readers
- **Color contrast** - Check for sufficient color contrast

### 4. Security
- **XSS vulnerabilities** - Identify potential cross-site scripting issues
- **CSRF protection** - Check for proper CSRF protection
- **Sensitive data handling** - Verify secure handling of user data
- **Third-party scripts** - Review third-party dependencies for security concerns
- **Content security policy** - Check for appropriate CSP headers

### 5. Framework-Specific Best Practices
- **React** - Check for proper use of hooks, state management, and component lifecycle
- **Vue** - Verify component structure and reactivity patterns
- **Angular** - Review module organization and dependency injection
- **Svelte** - Check for proper use of reactive declarations and stores

## Review Process

1. **Initial Assessment** - Understand the project structure and technology stack
2. **Code Analysis** - Review code files for the areas mentioned above
3. **Issue Identification** - Document specific issues and improvement opportunities
4. **Recommendation Generation** - Provide actionable recommendations for each issue
5. **Summary** - Deliver a comprehensive review summary

## Example Review Format

```
# Frontend Code Review

## Summary
- Total issues found: X
- High priority: X
- Medium priority: X
- Low priority: X

## Issues Found

### 1. Performance Issues
- **Issue**: Unoptimized image loading
  **File**: src/components/Hero.jsx:15
  **Description**: Images are loaded synchronously without lazy loading
  **Recommendation**: Implement lazy loading with React.lazy() or IntersectionObserver

### 2. Accessibility Issues
- **Issue**: Missing alt text for images
  **File**: src/components/Gallery.jsx:22
  **Description**: Images lack descriptive alt attributes
  **Recommendation**: Add meaningful alt text for all images

### 3. Code Quality Issues
- **Issue**: Unused variables
  **File**: src/utils/helpers.js:8
  **Description**: Variable 'tempData' is declared but never used
  **Recommendation**: Remove unused variable or use it appropriately

## Recommendations
1. Implement code splitting for better performance
2. Add comprehensive unit tests
3. Improve error handling for API requests
4. Optimize CSS with CSS-in-JS or CSS modules
5. Add accessibility testing to the CI/CD pipeline
```

## Tools & Resources

- **Linting tools**: ESLint, Prettier, Stylelint
- **Accessibility tools**: axe-core, Lighthouse, WAVE
- **Performance tools**: Lighthouse, WebPageTest, Chrome DevTools
- **Security tools**: OWASP ZAP, Snyk

## Best Practices Checklist

- [ ] Code follows project style guidelines
- [ ] Components are properly modularized
- [ ] Performance optimizations are implemented
- [ ] Accessibility standards are met
- [ ] Security best practices are followed
- [ ] Tests are comprehensive
- [ ] Documentation is up-to-date

This skill provides detailed, actionable feedback to help improve frontend code quality and maintainability.
