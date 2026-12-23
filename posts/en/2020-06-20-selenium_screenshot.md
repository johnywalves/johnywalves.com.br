---
title: Screenshot automation with Selenium
description: Saving screenshots of web pages with Selenium and Python
date: 2020-06-20 17:50:32
tags:
  - Automation
  - Selenium
  - Tests
---

Doing repetitive work is a waste of time. Luckily, robots exist to help with these tasks, and to automate web interfaces we can use Selenium with Python

## Installing packages

Install the `selenium` and `webdriver-manager` packages with pip

```bash
pip install selenium webdriver-manager
```

## Step by step

Writing the code for our little robot

### Opening the browser

Importing the WebDriver from the Selenium library

```python
from selenium import webdriver
```

We can create the driver for Google Chrome `driver = webdriver.Chrome()` or Mozilla Firefox `driver = webdriver.Firefox()`, together with the option to not show the graphical interface

Adding the call to `webdriver_manager` to install the webdriver automatically

```python
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

from selenium.webdriver.chrome.service import Service as ChromeService
from webdriver_manager.chrome import ChromeDriverManager

options = Options()
options.add_argument("--headless")
driver = webdriver.Chrome(service=ChromeService(ChromeDriverManager().install()), options = options)
```

or with Firefox

```python
from selenium import webdriver

from selenium.webdriver.firefox.service import Service as FirefoxService
from webdriver_manager.firefox import GeckoDriverManager

fireFoxOptions = webdriver.FirefoxOptions()
fireFoxOptions.add_argument('-headless')
driver = webdriver.Firefox(service=FirefoxService(GeckoDriverManager().install()), options=fireFoxOptions)
```

### Navigating and waiting for the page to load

```python
url = "https://www.google.com/"
driver.get(url)
```

Using the options available in [Query By](https://www.selenium.dev/selenium/docs/api/py/webdriver/selenium.webdriver.common.by.html) with the Query Selector to find the search field on the Google page

```python
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

searchField = WebDriverWait(driver, 10).until(
  EC.presence_of_element_located((By.CSS_SELECTOR, "[name=q]"))
)
```

### Resizing the browser window

```python
driver.set_window_size(1800, 1200)
```

### Taking a picture

```python
driver.save_screenshot("open.png")
```

### Typing text in the box

```python
searchField.send_keys("orange")
searchField.send_keys(Keys.ENTER)
```

### Clicking the element

Finding the link to the images using the CSS selector

```python
imageTab = driver.find_element(By.CSS_SELECTOR, "#top_nav a")
imageTab.click()
```

## Putting it all together

Everything together, running invisibly (headless) in Chrome

```python
import time

from selenium import webdriver
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.chrome.options import Options

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from selenium.webdriver.chrome.service import Service as ChromeService
from webdriver_manager.chrome import ChromeDriverManager

# Main
def main():
  # Start the WebDriver
  options = Options()
  options.add_argument("--headless")
  driver = webdriver.Chrome(service=ChromeService(ChromeDriverManager().install()), options=options)

  # Open the address
  driver.get("https://www.google.com/")

  # Wait until the search box appears
  searchField = WebDriverWait(driver, 10).until(
    EC.presence_of_element_located((By.CSS_SELECTOR, "[name=q]"))
  )

  # Take a screenshot
  driver.save_screenshot("open.png")

  # Change the window size
  driver.set_window_size(1800, 1200)

  # Take a screenshot of the enlarged window
  driver.save_screenshot("max.png")

  # Type the word "orange" in the search box and press <Enter>
  searchField.send_keys("orange")
  searchField.send_keys(Keys.ENTER)
  # Wait for 10 seconds
  time.sleep(10)
  # Take a screenshot of the search results
  driver.save_screenshot("search.png")

  # Click the Images tab
  imageTab = driver.find_element(By.CSS_SELECTOR, "#top_nav a")
  imageTab.click()
  # Take a screenshot of the images
  driver.save_screenshot("imagens.png")

  # Close the browser
  driver.quit()

if __name__ == "__main__":
  main()
```

## Manual driver installation

We can use our own WebDriver instead of letting `webdriver-manager` download it, by getting the version that matches the browser, for example [Chrome Driver](https://chromedriver.chromium.org/downloads) and [Firefox Driver](https://github.com/mozilla/geckodriver/releases), and placing them in one of the PATH directories, depending on the system

```bash
# Windows
echo %PATH%
# Linux
echo $PATH
```

Replace the driver initialization with

```python
driver = webdriver.Chrome(options = options)
```

## Possible problems

On Linux, some packages are required to run Chrome Driver

If needed, run `sudo apt install libnss`

If it still fails to run, try `sudo apt install libnss3-dev libgdk-pixbuf2.0-dev libgtk-3-dev libxss-dev`

If needed, also add `sudo apt install libgconf-2-4 libatk1.0-0 libatk-bridge2.0-0 libgdk-pixbuf2.0-0 libgtk-3-0 libgbm-dev libnss3-dev libxss-dev`

To add libasound2: `sudo apt install libasound2`

## References

[Python Selenium](https://www.selenium.dev/selenium/docs/api/py/)

[PyPi - Webdriver Manager](https://pypi.org/project/webdriver-manager/)
