---
name: code-reviewer
description: Reviews code for best practices, bugs, and improvements. Invoke when user asks for code review or before merging changes.
---

# Code Reviewer

This skill reviews code for best practices, bugs, and improvements across various programming languages and frameworks.

## Review Areas

### 1. Code Quality
- **Readability** - Code should be easy to understand and follow
- **Maintainability** - Code should be easy to maintain and extend
- **Consistency** - Code should follow consistent style and conventions
- **Documentation** - Code should be well-documented

### 2. Best Practices
- **Language-specific best practices** - Follow idiomatic patterns for the language
- **Framework-specific best practices** - Follow recommended patterns for the framework
- **Design patterns** - Use appropriate design patterns
- **Performance best practices** - Write efficient code

### 3. Bugs & Issues
- **Syntax errors** - Check for syntax issues
- **Logic errors** - Identify logical flaws
- **Edge cases** - Check for edge case handling
- **Error handling** - Ensure proper error handling

### 4. Security
- **Vulnerabilities** - Identify security vulnerabilities
- **Injection attacks** - Check for SQL injection, XSS, etc.
- **Authentication** - Review authentication implementation
- **Authorization** - Review authorization checks

### 5. Performance
- **Optimization opportunities** - Identify performance bottlenecks
- **Resource usage** - Check for efficient resource usage
- **Algorithm complexity** - Review algorithm efficiency
- **Memory management** - Check for memory leaks

## Review Process

1. **Initial Assessment** - Understand the codebase and its purpose
2. **Code Analysis** - Review code files for the areas mentioned above
3. **Issue Identification** - Document specific issues and improvement opportunities
4. **Recommendation Generation** - Provide actionable recommendations for each issue
5. **Summary** - Deliver a comprehensive review summary

## Example Review Format

```
# Code Review

## Summary
- Total issues found: X
- High priority: X
- Medium priority: X
- Low priority: X

## Issues Found

### 1. Code Quality Issues
- **Issue**: Unclear variable naming
  **File**: src/utils/helpers.js:12
  **Description**: Variable name 'data' is too generic and doesn't convey its purpose
  **Recommendation**: Rename to something more descriptive like 'userData'

### 2. Best Practice Issues
- **Issue**: Unused import
  **File**: src/components/Button.jsx:3
  **Description**: Import 'lodash' is not used in the file
  **Recommendation**: Remove unused import

### 3. Bug Issues
- **Issue**: Null reference
  **File**: src/services/api.js:45
  **Description**: Possible null reference when accessing response.data
  **Recommendation**: Add null check before accessing response.data

### 4. Security Issues
- **Issue**: SQL injection vulnerability
  **File**: src/db/queries.js:23
  **Description**: Directly interpolating user input into SQL query
  **Recommendation**: Use parameterized queries

### 5. Performance Issues
- **Issue**: Inefficient loop
  **File**: src/utils/processData.js:15
  **Description**: Nested loops with O(n^2) complexity
  **Recommendation**: Use a more efficient algorithm

## Recommendations
1. Implement code linting and formatting
2. Add unit tests for critical functionality
3. Improve error handling throughout the codebase
4. Optimize database queries
5. Implement security scanning in CI/CD pipeline
```

## Tools & Resources

- **Linting tools**: ESLint, Pylint, RuboCop, StyleCop
- **Static analysis tools**: SonarQube, CodeQL, Bandit
- **Security tools**: OWASP ZAP, Snyk, Dependabot
- **Performance tools**: Profilers, benchmarking tools

## Best Practices Checklist

- [ ] Code follows language-specific style guidelines
- [ ] Functions are single-purpose and well-named
- [ ] Error handling is comprehensive
- [ ] Security best practices are followed
- [ ] Performance is optimized where necessary
- [ ] Code is well-documented
- [ ] Tests are comprehensive

This skill provides detailed, actionable feedback to help improve code quality and maintainability.
