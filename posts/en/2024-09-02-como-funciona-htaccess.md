---
title: Apache Routes - How .htaccess Works
description: Apache HTTP Server configuration with .htaccess for directory rules
date: 2024-09-02 07:52:23 -0300
tags:
  - Web
  - Server
  - Apache
---

While working on a PHP project recently, I needed to understand how `.htaccess` works to configure the Apache HTTP Server, better known as Apache 2

## Directory redirects

When requesting certain addresses, we want to tell browsers, or any tool consuming the service, that some behaviors should differ from the default

### Enable the module

To perform redirects we must enable the appropriate module

On Linux, you only need to run the command:

```bash
sudo a2enmod rewrite
```

Inside `.htaccess`, after checking that the module is available, we must enable it and add the directives as in the snippet below

```ruby
<IfModule mod_rewrite.c>
    RewriteEngine on

    # where the redirects live
</IfModule>
```

### Redirect examples

Redirect from the HTTP protocol to HTTPS; we can add the condition `RewriteCond %{HTTP_HOST} !localhost` to make local testing easier

```ruby
RewriteCond %{HTTPS} off
RewriteCond %{HTTP:X-Forwarded-Proto} !https
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

Redirect from the "www" subdomain to the empty subdomain

```ruby
RewriteCond %{HTTPS} on
RewriteCond %{HTTP_HOST} ^www\.(.*)$ [NC]
RewriteRule ^(.*)$ https://%1/$1 [R=301,L]
```

Force a trailing `/` on addresses

```ruby
RewriteCond %{REQUEST_URI} /+[^\.]+$
RewriteRule ^(.+[^/])$ %{REQUEST_URI}/ [R=301,L]
```

Redirect for PHP projects that handle route parameters

```ruby
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ /index.php?/$1 [L]
```

## Character definitions

This is not a complete list, just a summary for quick reference

| Character/Flag     | Definition                                                                                                                                                                                                    |
| ------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| #                  | Tells the server to ignore the line. Used to add comments.                                                                                                                                                    |
| [F]                | Forbidden: tells the server to return a 403 Forbidden error to the client.                                                                                                                                    |
| [L]                | Last rule: tells the server to stop rewriting after the previous directive is processed.                                                                                                                      |
| [N]                | Next: tells Apache to run the rewrite rule again until all rewriting is complete.                                                                                                                             |
| [G]                | Gone: tells the server to deliver the Gone status message (no longer exists).                                                                                                                                 |
| [P]                | Proxy: tells the server to handle requests using mod_proxy.                                                                                                                                                   |
| [C]                | Chain: tells the server to chain the current rule with the previous rule.                                                                                                                                     |
| [R]                | Redirect: tells Apache to redirect to the specified URL. Note that the default status code for the [R] flag is 302 (temporary); for permanent redirects, use [R=301].                                         |
| [NC]               | No case: makes any associated argument case-insensitive.                                                                                                                                                      |
| [PT]               | Pass through: tells mod_rewrite to pass the rewritten URL on for further processing.                                                                                                                          |
| [OR]               | Or: specifies a logical "or" that links two expressions, so that if either one is true, the associated rule is applied.                                                                                       |
| [NE]               | No escape: tells the server to interpret the output without escaping characters.                                                                                                                              |
| [NS]               | No subrequest: tells the server to skip the directive if it is an internal subrequest.                                                                                                                        |
| [QSA]              | Query string append: tells the server to add the query string to the end of the expression.                                                                                                                   |
| [S=x]              | Skip: tells the server to skip the next "x" rules if a match is found.                                                                                                                                        |
| [E=var:value]      | Environment variable: tells the server to set the variable "var" to "value".                                                                                                                                  |
| [T=MIME-type]      | MIME type: declares the MIME type of the target resource.                                                                                                                                                     |
| [xyz]              | Character class: any character inside the brackets will be a match. For example, “[xyz]” will match any of the characters x, y, or z.                                                                         |
| [xyz]+             | Character class in which any combination of items inside the brackets will be a match. For example, “[xyz]+” will match any number of x's, y's, z's, or any combination of them.                             |
| [^xyz]             | Not inside a character class. For example, [^xyz] will match any character that is not x, y, or z.                                                                                                            |
| [a-z]              | A hyphen "-" between two characters inside a character class denotes the range of characters between them. For example, [a-zA-Z] matches all lowercase and uppercase letters.                                |
| a{n}               | Exact number, n, of the preceding character, a. For example, x{3} matches exactly three x's.                                                                                                                  |
| a{n,}              | Specifies n or more of the preceding character. For example, x{3,} matches three or more x's.                                                                                                                 |
| a{n,m}             | Specifies a range of numbers, between n and m, of the preceding character, a. For example, x{3,7} matches three, four, five, six, or seven x's.                                                               |
| ()                 | Used to group characters together, treating them as a single unit. For example, (htaccess)?book will match "book", with or without the "htaccess" prefix.                                                    |
| ^                  | Denotes the start of a regular expression. For example, "^Hello" will match any string that starts with "Hello". Without the caret "^", "Hello" would match anywhere in the string.                           |
| $                  | Denotes the end of a regular expression. For example, "world$" will match any string that ends with "world". Without the dollar sign "$", "world" would match anywhere in the string.                         |
| ?                  | Declares the preceding character as optional. For example, "monzas?" will match "monza" or "monzas". In other words, "x?" matches zero or one "x".                                                            |
| !                  | Declares negation. For example, "!string" matches everything except "string".                                                                                                                                 |
| .                  | A literal dot (or period) indicates any single arbitrary character.                                                                                                                                           |
| -                  | Tells Apache NOT to rewrite the URL. Example syntax: "example.com - [F]"                                                                                                                                      |
| \*                 | Matches one or more of the preceding character. For example, "G+" matches one or more G's, while "+" will match one or more characters of any kind.                                                          |
| -                  | Matches zero or more of the preceding character. For example, use ".\_" as a wildcard.                                                                                                                        |
| \|                 | Declares a logical "or" operator. For example, "(x \| y)" matches "x" or "y".                                                                                                                                 |
| \                  | Escapes special characters, such as: ^ $ ! . \_ ( ) [ ] { } \                                                                                                                                                 |
| \.                 | Indicates a literal (escaped) dot.                                                                                                                                                                            |
| /\_                | Zero or more slashes.                                                                                                                                                                                         |
| .\_                | Zero or more arbitrary characters.                                                                                                                                                                            |
| ^$                 | Defines an empty string.                                                                                                                                                                                      |
| ^.\_$              | The standard pattern to match everything.                                                                                                                                                                     |
| [^/.]              | Defines a character that is neither a slash nor a dot.                                                                                                                                                        |
| [^/.]+             | Defines any number of characters that contain neither a slash nor a dot.                                                                                                                                      |
| http://            | This is a literal statement — in this case, the literal string of characters, "http://".                                                                                                                      |
| ^example.\*        | Matches a string that starts with the term "example", followed by any character(s).                                                                                                                           |
| **^example\.com$** | Defines the exact string, "example.com".                                                                                                                                                                      |
| **-d**             | Tests whether the string is an existing directory.                                                                                                                                                            |
| **-f**             | Tests whether the string is an existing file.                                                                                                                                                                 |
| **-s**             | Tests whether the file in the test string has a non-zero value.                                                                                                                                               |

## References

[.htaccess - made easy](https://htaccessbook.com/free/htaccess-character-definitions.pdf)
[.htaccess Snippets](https://github.com/phanan/htaccess)
