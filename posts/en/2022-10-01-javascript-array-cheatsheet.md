---
title: JavaScript Array - Cheatsheet
description: Cheatsheet for working with arrays in JavaScript
date: 2022-10-01 12:48:58 -0300
tags:
  - Array
  - Cheatsheet
---

A small collection of utilities for handling arrays in JavaScript, which I keep adding to over time

## Unique elements

Remove repeated elements from a list

```javascript
const filtered = list.filter((value, index, array) => array.indexOf(value) === index)
```

or 

```javascript
const filtered = [... new Set([...list])]
```

## N elements

Generating a list with n elements

Returns a list with `<number of elements>` of `undefined`

```javascript
Array.from({ length: "<number of elements>" })
```

## Sorting elements

In ascending order

```javascript
const sorted = list.sort((a, b) => a - b)
```

In descending order

```javascript
const sorted = list.sort((a, b) => b - a)
```

Reverse the list elements

```javascript
const sorted = list.reverse()
```

## Summing values

`0`: initial value;
`p`: previous value;
`c`: current value.

```javascript
const sum = list.reduce((p, c) => p + c, 0)
```

## Grouping by property

```javascript
const items = [
  { nome: 'Item 1', grupo: 'A' },
  { nome: 'Item 2', grupo: 'B' },
  { nome: 'Item 3', grupo: 'A' },
  { nome: 'Item 4', grupo: 'B' },
  { nome: 'Item 5', grupo: 'C' }
];

const groupedItems = items.reduce((grupos, item) => {
  (grupos[item.grupo] = grupos[item.grupo] || []).push(item);
  return grupos;
}, {});

console.log(groupedItems);
```
