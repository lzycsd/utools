---
name: fix
description: Fixes linting and formatting errors in code. Invoke when user needs to fix linting issues, formatting problems, or code style violations.
---

# Fix: Linting and Formatting Error Fixer

This skill helps fix linting and formatting errors in code, ensuring code follows best practices and style guidelines.

## Supported Languages

- **JavaScript/TypeScript** - ESLint, Prettier
- **Python** - Pylint, Black
- **Java** - Checkstyle, Google Java Format
- **CSS/SCSS** - Stylelint
- **HTML** - HTMLHint
- **PHP** - PHPCS, PHP-CS-Fixer
- **Ruby** - RuboCop
- **Go** - go fmt

## Common Issues Fixed

### 1. JavaScript/TypeScript
- **ESLint errors**: Unused variables, missing semicolons, incorrect indentation
- **Prettier formatting**: Consistent spacing, line breaks, and quotes
- **TypeScript errors**: Type mismatches, missing type annotations

### 2. Python
- **Pylint errors**: Unused imports, variable naming violations, code complexity
- **Black formatting**: Consistent line length, indentation, and spacing

### 3. Java
- **Checkstyle errors**: Code style violations, indentation issues
- **Google Java Format**: Consistent formatting across the codebase

### 4. CSS/SCSS
- **Stylelint errors**: Invalid selectors, missing units, duplicate properties
- **Formatting**: Consistent indentation, spacing, and organization

## Fixing Process

### 1. Analysis
- **Identify errors**: Run linter/formatter to identify issues
- **Categorize issues**: Group similar issues together
- **Prioritize fixes**: Focus on critical errors first

### 2. Fix Application
- **Automated fixes**: Use tools to automatically fix issues
- **Manual fixes**: Address issues that require manual intervention
- **Verification**: Run linter/formatter again to ensure fixes worked

### 3. Best Practices
- **Pre-commit hooks**: Set up pre-commit hooks to catch issues early
- **CI/CD integration**: Include linting/formatting in CI/CD pipeline
- **Editor integration**: Configure editors to automatically fix issues

## Example Usage

### JavaScript/TypeScript Fix Example

**Before**:
```javascript
function hello() {
console.log('Hello world');
}
const name = "John";
console.log(name)
```

**After**:
```javascript
function hello() {
  console.log('Hello world');
}
const name = 'John';
console.log(name);
```

### Python Fix Example

**Before**:
```python
def hello():
    print("Hello world")
name = "John"
print(name)
```

**After**:
```python
def hello():
    print("Hello world")

name = "John"
print(name)
```

### CSS Fix Example

**Before**:
```css
body{margin:0;padding:0}
.container{width:100%;height:100%}
```

**After**:
```css
body {
  margin: 0;
  padding: 0;
}

.container {
  width: 100%;
  height: 100%;
}
```

## Tools & Configuration

### JavaScript/TypeScript
- **ESLint**: `eslint --fix`
- **Prettier**: `prettier --write`
- **Configuration files**: `.eslintrc.js`, `.prettierrc`

### Python
- **Pylint**: `pylint` (with manual fixes)
- **Black**: `black`
- **Configuration files**: `pyproject.toml`

### Java
- **Checkstyle**: `checkstyle` (with manual fixes)
- **Google Java Format**: `google-java-format`
- **Configuration files**: `checkstyle.xml`

### CSS/SCSS
- **Stylelint**: `stylelint --fix`
- **Configuration files**: `.stylelintrc`

## How to Use This Skill

1. **To fix linting errors**: Share the code with linting issues
2. **To fix formatting issues**: Share the code with formatting problems
3. **To set up linting/formatting**: Ask for guidance on configuring linting and formatting tools
4. **To fix specific issues**: Mention the specific linting or formatting issues you need help with

This skill will help you maintain clean, consistent code that follows best practices and style guidelines.
