---
title: React Hooks - Cheatsheet
description: Cheatsheet of a few Hooks to solve some common situations
date: 2022-05-05 09:01:55 -0300
tags:
  - Cheatsheet
  - React Hooks
---

_Hooks_ are an excellent way to create and access features in components. We don't need to restrict ourselves to the built-in _hooks_, which gives us the freedom to create our own

## useListener

Watch the window (_window_) activity with a small delay, in order to avoid excessive updates.

```javascript
import { useEffect, useRef } from "react"

const useListener = (type: string, callback: () => void, delay?: number) => {
  const savedTimer = useRef<NodeJS.Timeout | null>(null)
  const savedCallback = useRef(callback)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    if (delay >= 0) {
      const actionListener = () => {
        savedTimer.current && clearTimeout(savedTimer.current)
        savedTimer.current = setTimeout(savedCallback.current, delay)
      }

      window.addEventListener(type, actionListener)
      return () => window.removeEventListener(type, actionListener)
    }
  }, [type, delay])
}

export default useListener
```

An example to "listen" to the browser scroll

```javascript
useListener("scroll", onScroll)
```

## useInterval

_Hook_ to run a function at set intervals

```javascript
import { useEffect, useRef } from "react"

const useInterval = (callback: () => void, delay?: number) => {
  const savedTimer = useRef<NodeJS.Timeout | null>(null)
  const savedCallback = useRef(callback)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    savedTimer.current = setInterval(savedCallback.current, delay)
    return () => {
      savedTimer.current && clearTimeout(savedTimer.current)
    }
  }, [])
}

export default useInterval
```

## useDebounce

In some situations, when responding to user actions, it's advisable to introduce a small delay before applying the changes. For example, when we're capturing typing in a text box (_input_), reacting to every key press can result in excessive processing. To get around this, we can add a delay to the response

```typescript
import { useEffect, useState } from "react"

const useDebounce = <T>(value: T, delay?: number): T => {
  const savedTimer = useRef<NodeJS.Timeout | null>(null)
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    savedTimer.current = setTimeout(
      () => setDebouncedValue(value),
      delay || 500
    )

    return () => {
      savedTimer.current && clearTimeout(savedTimer.current)
    }
  }, [value, delay])

  return debouncedValue
}

export default useDebounce
```

## References

[usehooks-ts - useDebounce](https://usehooks-ts.com/react-hook/use-debounce)
