---
title: Skeleton animation for elements
description: Using HTML, CSS and keyframes to animate loading element skeletons with a gradient
date: 2023-07-23 18:07:35 -0300
tags:
  - Animation
  - Interface
  - Loading
---

A "loading" animation, like the one shown below, is useful to indicate that some element, piece of information or code execution is in progress:

<div class="content-box">
  <div class="spinner"></div>
</div>

An excellent collection can be found at [Loader Generator](https://www.cssportal.com/css-loader-generator/)

## Element skeletons

Using skeletons conveys the idea of an organized structure, giving users a more comfortable feel while content is loading.

<div class="content-box">
  <div class="card column">
    <div class="column">
      <div class="row">
        <picture class="image_profile skeletable skeleton">
          <img />
        </picture>
        <h1 class="name skeletable skeleton">&nbsp;</h1>
      </div>
      <div class="column description">
        <p class="line skeletable skeleton">&nbsp;</p>
        <p class="line skeletable skeleton">&nbsp;</p>
        <p class="line skeletable skeleton">&nbsp;</p>
      </div>
    </div>
    <div class="detail">
      <div class="badge skeletable skeleton"></div>
      <div class="badge skeletable skeleton"></div>
    </div>
  </div>
</div>

To implement this behavior, just add the `skeleton` class, which contains the `shine` animation, and apply `pointer-events: none` to prevent links and buttons from being activated

```css
.skeleton {
  background: linear-gradient(110deg, #dcdcdc 20%, #f4f4f4 60%, #dcdcdc 80%);
  background-size: 200% 100%;
  animation: 1.5s shine linear infinite;
  pointer-events: none;
}

@keyframes shine {
  to {
    background-position-x: -200%;
  }
}
```

<style>
  .content-box {
    display: block;
    width: 100%;
    padding: 1rem 0 3rem;
  }

  .skeletable {
    background-color: var(--color-text);
    border-radius: 0.25rem;
  }

  .column {
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: flex-start;
    gap: 1rem;
  }

  .row {
    width: 100%;
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
    align-items: flex-end;
    gap: 1rem;
  }

  .card {
    background-color: var(--white);
    margin: 0 auto;
    box-shadow: 0 0 4px 2px var(--shadow-colors), 4px 4px 8px 4px var(--shadow-colors);

    justify-content: space-between;

    width: 20rem;
    height: 22rem;
    border-radius: 1rem;
    padding: 1rem;
  }

  .image_profile {
    width: 5rem;
    height: 5rem;
    border-radius: 50%;
  }

  .name {
    margin: 0 !important;
    line-height: 2.5rem;
    flex-grow: 1;
  }

  .description {
    align-items: normal;
  }

  .line {
    margin: 0 !important;
    line-height: 1.5rem !important;
    flex-grow: 1 !important;
  }

  .detail {
    width: 100%;
    align-self: flex-end;
    justify-self: flex-end;

    display: flex;
    flex-direction: row;
    justify-content: flex-end;
    align-items: flex-end;
    gap: 1rem;
  }

  .badge {
    width: 5rem;
    height: 5rem;
  }

  .skeleton {
    background: linear-gradient(
      110deg,
      #dcdcdc 20%,
      #f4f4f4 60%,
      #dcdcdc 80%
    );
    background-size: 200% 100%;
    animation: 1.5s shine linear infinite;
    pointer-events: none;
  }

  @keyframes shine {
    to {
      background-position-x: -200%;
    }
  }

  .spinner {
    border: 0.5rem solid var(--color-line);
    border-left-color: var(--highlight);
    height: 4rem;
    width: 4rem;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
