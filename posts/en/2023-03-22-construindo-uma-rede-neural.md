---
title: Building a neural network
description: Creating a neural network structure from scratch with Python
date: 2023-03-22 11:58:13 -0300
tags:
  - Neural Network
  - Machine Learning
---

I'm planning a few articles on applying neural networks, but first it's better to explain the basic concepts and their applications, so let's build our own neural network

## Concepts

First, the neuron model we're going to use and how it's organized into a structure to form a network

### Perceptron model

A mathematical model that receives values, multiplied by their corresponding weights, with the results summed and adjusted at the output to 1 or 0, shown in the image below:

<p class="center bold">The structure of an artificial neuron of the&nbsp;<em>Perceptron</em>&nbsp;type (or McCulloch-Pitts neuron)</p>

![A large sphere with a sigma symbol, spheres on the left and arrows connecting them to the large one, and an arrow pointing right connecting to another sphere](/figures/simulator_perceptron.jpg "Perceptron algorithm")

<p class="center">Source: adapted from Silva et al. (2016)<p>

The figure illustrates a simulation of how a neuron works in the _Perceptron_ model, with input values **{x<sub>0</sub>, x<sub>1</sub>, x<sub>2</sub> ... x<sub>d</sub>}** being multiplied by synaptic weights **{w<sub>01</sub>, w<sub>02</sub>, w<sub>03</sub> ... w<sub>0d</sub>}**, respectively

These values are summed and increased by an external value **b<sub>0</sub>**, also a weight, producing the sum **v<sub>0</sub>**, which is applied to the function **f(.)** to generate the output value **y<sub>0</sub>**

Where **x<sub>0</sub>, x<sub>1</sub>, x<sub>2</sub> ... x<sub>d</sub>**, **w<sub>01</sub>, w<sub>02</sub>, w<sub>03</sub> ... w<sub>0d</sub>**, **b<sub>0</sub>** and **v<sub>0</sub>** are values between 0 and 1, and **y<sub>0</sub>** has a value of 0 or 1

The function **f(.)** is determined by a threshold value, depending on the application, returning 0 or 1

<svg version="1.1" xmlns="http://www.w3.org/2000/svg" class="center" width="350" height="100" viewBox="0 0 280 80">
    <g fill="var(--texts)" font-size="1rem" font-weight="700">
        <text x="0" y="44"><tspan>y<tspan font-size="0.5rem">0</tspan></tspan></text>
        <text x="25" y="60" font-size="64px"><tspan font-weight="300">{</tspan></text>
        <text x="52" y="35">
            <tspan>0</tspan> <tspan font-weight="300">if</tspan> <tspan>v<tspan font-size="0.5rem">0</tspan></tspan> <tspan font-weight="300">less than or equal to</tspan> <tspan>threshold</tspan>
        </text>
        <text x="52" y="60">
            <tspan>1<tspan> <tspan font-weight="300">if</tspan> <tspan>v</tspan><tspan font-size="0.5rem">0</tspan> <tspan font-weight="300">greater than</tspan> </tspan>threshold</tspan>
        </text>
    </g>
</svg>

### Multilayer

Applying the neuron model in sequence, with the values **v<sub>0</sub>** (the sum) being used as input values for other neurons

<p class="center bold">Neural network with multiple layers of neurons</p>

<svg version="1.0" xmlns="http://www.w3.org/2000/svg" class="center" width="330" height="419" viewBox="0 0 330 419">
 <defs>
  <marker id="TriangleOutS" overflow="visible" orient="auto">
   <path transform="scale(.2)" d="m5.77 0-8.65 5v-10z" fill-rule="evenodd" stroke="var(--texts)" fill="var(--texts)" stroke-width="1pt"/>
  </marker>
 </defs>
 <g transform="translate(-212.14 -322.45)">
    <g transform="translate(197.51 334.13)">
        <path transform="translate(177.88 90.628)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#ab10d2"/>
        <g fill="none" marker-end="url(#TriangleOutS)" stroke="var(--texts)">
            <path d="m190.28 343.53 85.306-94.784" stroke-width="8"/>
            <path d="m180.8 185.84 85.306 31.882" stroke-width="10"/>
            <path d="m187.69 265.98 80.998-30.159" stroke-width="5"/>
            <path d="m185.11 103.98 90.476 100.82" stroke-width="5"/>
        </g>
        <path transform="translate(64.551 218.28)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#047391"/>
        <path transform="translate(64.551 48.485)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#047391"/>
        <path transform="translate(64.551 133.38)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#047391"/>
        <path transform="translate(64.551 -36.41)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#047391"/>
        <g fill="none" marker-end="url(#TriangleOutS)" stroke="var(--texts)">
            <path d="m70.503 297.86 87.891-93.923" stroke-width="5"/>
            <path d="m71.364 300.44 79.274-23.265" stroke-width="8"/>
            <path d="m73.088 163.44 85.306 83.583" stroke-width="8"/>
            <path d="m69.641 154.82 84.444-45.669" stroke-width="10"/>
            <path d="m71.364 157.41 81.859 21.542" stroke-width="10"/>
            <path d="m69.641 299.58 84.444 43.945" stroke-width="10"/>
        </g>
        <path transform="translate(-49.083 162.22)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#00a33d"/>   
        <path transform="translate(-49.083 19.95)" d="m143.96 136.45c5e-3 15.872-12.86 28.742-28.733 28.742-15.872 0-28.738-12.87-28.733-28.742-0.0051-15.872 12.86-28.742 28.733-28.742 15.872 0 28.738 12.87 28.733 28.742z" fill="#00a33d"/>
    </g>
    <g fill="var(--texts)" font-family="Calibri" font-size="24px" stroke-linecap="square" stroke-linejoin="round" stroke-width="4" text-anchor="middle">
        <text x="270" y="365" text-align="center" style="line-height:0%"><tspan style="line-height:1.25"><tspan>input</tspan></tspan><tspan x="270" y="395" style="line-height:1.25"><tspan>layer</tspan></tspan></text>
        <text x="375" y="365" text-align="center" style="line-height:0%"><tspan style="line-height:1.25"><tspan>hidden</tspan></tspan><tspan x="375" y="395" style="line-height:1.25"><tspan>layer</tspan></tspan></text>
        <text x="490" y="365" text-align="center" style="line-height:0%"><tspan style="line-height:1.25"><tspan>output</tspan></tspan><tspan x="490" y="395" style="line-height:1.25"><tspan>layer</tspan></tspan></text>
    </g>
 </g>
</svg>

<p class="center">Source: adapted from Wikipedia<p>

Each layer has a name:

- **input layer**: Initial values, coming in through the data input; they can be coordinates, the structure of an image, among other things;
- **hidden layer**: The layers with the neurons that are neither input nor output;
- **output layer**: Output of values, which can have one or more outputs, all being 0 or 1.

## Implementation

Now that we have the concepts in hand, let's move on to the application, with only one hidden layer

### Math

In the example we'll use a network with three (3) neurons in the input layer, five (5) in the hidden layer and only two (2) in the output layer

For the **input layer** (_layer_input_), as a parameter we create a matrix with the number of inputs (3) containing the desired values, for example:

```python
A = [0.1, 0.2, 0.3]
```

As **input layer weights** (_weight_input_) we need a matrix with the number of inputs (3) and the number of hidden neurons (5), for example:

```python
B = [
        [0.11, 0.12, 0.13, 0.14, 0.15],
        [0.21, 0.22, 0.23, 0.24, 0.25],
        [0.31, 0.32, 0.33, 0.34, 0.35]
]
```

To calculate the output, the **hidden layer weights** (_weight_hidden_) need a matrix with dimensions of the number of hidden neurons (5) by the number of outputs (2), for example:

```python
C = [
        [0.11, 0.12],
        [0.21, 0.22],
        [0.31, 0.32],
        [0.41, 0.42],
        [0.51, 0.52]
]
```

To calculate the first pass, from the input layer to the hidden layer, we can use **matrix multiplication** of the input values and weights

> Remember that the index in most programming languages starts at 0, so **A[0][1]** is equal to **a<sub>1, 2<sub>**

Applying the multiplication between `A` and `B` we get:

```python
X = [
    A[0] * B[0][0]  +  A[1] * B[1][0]  +  A[2] * B[2][0],
    A[0] * B[0][1]  +  A[1] * B[1][1]  +  A[2] * B[2][1],
    A[0] * B[0][2]  +  A[1] * B[1][2]  +  A[2] * B[2][2],
    A[0] * B[0][3]  +  A[1] * B[1][3]  +  A[2] * B[2][3],
    A[0] * B[0][4]  +  A[1] * B[1][4]  +  A[2] * B[2][4]
]
```

To apply this formula, we'll use the Python package called NumPy; we have an article explaining [how to install packages in Python](/ambiente-python/)

The `dot` function computes the product of two matrices, and using it we get

```python
import numpy as np

X = np.dot(A, B)
```

So we get the result `[0.146, 0.152, 0.158, 0.164, 0.17]` in the variable X, with the values for the hidden layer

To get the final results, we take the values in `X` and multiply them by the weights in `C`, with the following code

```python
Y = np.dot(X, C)
```

So we get `[0.2509, 0.2588]`, which, depending on our threshold value for each output, can result in each one being 0 or 1

### Finally

Applying the classification function with the threshold values

```python
classifier = lambda idx, item: 0 if item <= thresholds[idx] else 1
```

Putting together what we have

```python
import numpy as np

def neural_network(layer_input, weight_input, weight_hidden, thresholds):
    layer_hidden = np.dot(layer_input, weight_input)
    layer_output = np.dot(layer_hidden, weight_hidden)

    enumerated = enumerate(layer_output)
    classifier = lambda idx, item: 0 if item <= thresholds[idx] else 1

    return [classifier(i, e) for i, e in enumerated]
```

That's it? Yep... that's it!

## References

[Tweet from Santiago](https://twitter.com/svpino/status/1582703127651721217)

[Deep Learning Book - O Perceptron](https://www.deeplearningbook.com.br/o-perceptron-parte-1/) (in Portuguese)

[But what is a neural network? | Chapter 1, Deep learning](https://www.youtube.com/watch?v=aircAruvnKk&t=2s&ab_channel=3Blue1Brown)

[NumPy - numpy.dot](https://numpy.org/doc/stable/reference/generated/numpy.dot.html)
