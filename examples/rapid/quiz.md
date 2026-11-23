---
title: "Signals: quick drill"
description: |
  A template for a quick drill: one short question at a time, answered from the keyboard (1 to 9 pick a
  choice, Enter moves on) or by pointer, with no going back. The score and the review are the normal ones.
id: signals-drill
view: rapid
time_limit: 10m
tags: [signals]
---

# Part 1: Fourier transform {id=fourier time=5m}

Pick an answer and move on; a question you cannot answer can be left blank.

## $x(t - t_0)$ has the transform $e^{-j\omega t_0} X(\omega)$. Which property is that? {type=single id=time-shift tags=fourier}

- [ ] Linearity
- [x] Time shift
- [ ] Scaling
- [ ] Convolution

::: hint
Look at what happens to $x$ itself: it is moved along the time axis.
:::

::: explanation
Shifting in time multiplies the transform by a phase factor: this is the time-shift property.
:::

## Which of these systems are linear and time-invariant? {type=multi id=lti tags=systems}

- [x] A convolution, $y(t) = x(t) * h(t)$
- [ ] A time scaling, $y(t) = x(2t)$
- [x] A derivative, $y(t) = \frac{dx}{dt}$
- [ ] A square, $y(t) = x(t)^2$

::: explanation
Convolution and differentiation are LTI. $x(2t)$ is linear but not time-invariant; $x(t)^2$ is not linear.
:::

## Every differentiable function is continuous. {type=truefalse id=diff-cont tags=calculus}

```answer
value: true
```

::: explanation
Differentiability at a point implies continuity there; the converse fails ($|x|$ at 0).
:::

# Part 2: Basics {id=basics time=5m}

Answer from memory.

::: passage
A sinusoid $x(t) = \sin(\omega t)$ repeats every $T = 2\pi / \omega$ seconds. Its frequency is $f = 1 / T$, measured in hertz.
:::

## What is the fundamental period, in seconds, of $x(t) = \sin(5\pi t)$? {type=numeric id=period tags=periodic}

```answer
value: 0.4
tolerance: 0.001
```

::: explanation
$T = 2\pi / \omega = 2\pi / 5\pi = 0.4$ s.
:::

## Which transform turns a convolution in time into a product? {type=short id=conv-product tags=fourier}

```answer
accept: ["fourier transform", "fourier", "laplace transform"]
```

::: explanation
Both the Fourier and the Laplace transforms turn convolution in time into multiplication.
:::

## The unit of frequency is the [[hertz|Hz]]. {type=blanks id=unit tags=periodic}

::: explanation
One hertz is one cycle per second.
:::

## Which of these is periodic? {type=single id=periodic-pick tags=periodic}

- [ ] The decay $e^{-t}$
- [x] The cosine $\cos(3t)$
- [ ] The parabola $t^2$

::: explanation
Only the cosine repeats; the exponential and the parabola never do.
:::
