---
name: pr-creator
description: Helps create pull requests with clear descriptions and proper formatting. Invoke when user needs to create a pull request, wants to improve an existing PR description, or needs guidance on PR best practices.
---

# PR Creator

This skill helps create pull requests with clear descriptions and proper formatting, following best practices for effective code reviews.

## PR Structure

### 1. Title
- **Format**: Brief, descriptive title that summarizes the changes
- **Best Practices**: 
  - Use imperative mood ("Add feature" not "Added feature")
  - Keep it under 50 characters
  - Be specific about what the PR does

### 2. Description
- **Format**: Clear, detailed description of the changes
- **Best Practices**:
  - Explain what the PR does and why
  - Include relevant context
  - Mention any breaking changes
  - Reference related issues

### 3. Changes Made
- **Format**: Bullet list of key changes
- **Best Practices**:
  - Be specific about what was changed
  - Group related changes together
  - Mention any files that were added, modified, or deleted

### 4. Testing
- **Format**: Description of testing performed
- **Best Practices**:
  - Explain how the changes were tested
  - Include any test cases
  - Mention any edge cases considered

### 5. Screenshots (if applicable)
- **Format**: Include screenshots for UI changes
- **Best Practices**:
  - Show before and after
  - Use clear, well-lit screenshots
  - Annotate if necessary

## PR Templates

### Feature PR Template

```markdown
# Feature: [Feature Name]

## Description

[Brief description of the feature]

## Changes Made

- [Change 1]
- [Change 2]
- [Change 3]

## Why This Change Is Needed

[Explain why this feature is necessary]

## Testing

[Describe how the feature was tested]

## Screenshots (if applicable)

[Add screenshots here]

## Related Issues

- Closes #123
- Related to #456
```

### Bug Fix PR Template

```markdown
# Bug Fix: [Bug Description]

## Description

[Brief description of the bug and fix]

## Changes Made

- [Change 1]
- [Change 2]
- [Change 3]

## Root Cause

[Explain what caused the bug]

## Testing

[Describe how the fix was tested]

## Related Issues

- Closes #123
```

### Refactor PR Template

```markdown
# Refactor: [Refactor Description]

## Description

[Brief description of the refactoring]

## Changes Made

- [Change 1]
- [Change 2]
- [Change 3]

## Why This Refactor Is Needed

[Explain why the refactoring was necessary]

## Testing

[Describe how the refactoring was tested]

## Related Issues

- Closes #123
- Related to #456
```

## PR Best Practices

### 1. Before Creating a PR
- **Ensure tests pass** - Run all tests before creating a PR
- **Update documentation** - Update any relevant documentation
- **Follow coding standards** - Ensure code follows project style guidelines
- **Keep PRs small** - Focus on one change per PR

### 2. When Creating a PR
- **Use a clear title** - Summarize the changes in the title
- **Write a detailed description** - Explain what the PR does and why
- **Reference related issues** - Link to any related issues
- **Add reviewers** - Assign appropriate reviewers
- **Set appropriate labels** - Use labels to categorize the PR

### 3. After Creating a PR
- **Respond to feedback** - Address any comments or feedback
- **Update the PR** - Make any necessary changes
- **Keep the PR updated** - Rebase or merge from main if needed
- **Thank reviewers** - Acknowledge feedback and contributions

## Example PRs

### Good PR Example

**Title**: Add user authentication feature

**Description**:

This PR adds user authentication functionality to the application, including:

- Email/password registration and login
- Social media login (Google, Facebook)
- Password reset functionality
- User profile management

## Changes Made

- Added `auth` directory with authentication-related code
- Modified `app.js` to include authentication routes
- Added `User` model to database
- Updated `package.json` with new dependencies

## Testing

- Tested registration and login flows
- Tested password reset functionality
- Tested social media login
- Tested edge cases (invalid inputs, duplicate emails)

## Related Issues

- Closes #123
- Related to #456

### Bad PR Example

**Title**: Fix stuff

**Description**:

Fixed some issues

## Changes Made

- Changed some files

## Testing

Tested it

## Related Issues

#123

## How to Use This Skill

1. **To create a new PR**: Describe the changes you've made and any relevant context
2. **To improve an existing PR**: Share the current PR description and ask for improvements
3. **To get PR best practices**: Ask for guidance on creating effective PRs

This skill will help you create well-structured, informative PRs that make it easier for reviewers to understand and approve your changes.
