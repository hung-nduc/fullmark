---
title: "Paper 3: Quick drill"
description: |
  A drill played one question at a time, with no going back. Two parts.
id: drill
view: rapid
profile: exam
materials: [materials/formulas.md]
tags: [drill]
---

# Part 1: Frequency {id=frequency}

Pick an answer and move on; a question you cannot answer can be left blank.

## A signal repeats 10 times each second. What is its period, in seconds? {type=numeric id=period tags=frequency}

```answer
value: 0.1
tolerance: 0.001
```

::: explanation
The period is the inverse of the frequency, so $T = 1/10 = 0.1$ seconds.
:::

## Which of these is periodic? {type=single id=periodic tags=frequency}

- [ ] The decay $e^{-t}$
- [ ] The parabola $t^2$
- [ ] The step $u(t)$
- [x] The cosine $\cos(3t)$

::: explanation
Only the cosine repeats; the decay, the parabola and the step never do.
:::

## The unit of frequency is the [[hertz|Hz]]. {type=blanks id=hertz tags=frequency}

::: explanation
One hertz is one cycle each second, which is the unit of frequency.
:::

# Part 2: Systems {id=systems}

::: passage
A system takes an input $x(t)$ and gives an output $y(t)$. It is linear when doubling the input doubles the output, and time-invariant when delaying the input only delays the output.
:::

## Which of these systems are linear and time-invariant? {type=multi id=lti tags=systems}

- [x] A convolution, $y(t) = x(t) * h(t)$
- [ ] A time scaling, $y(t) = x(2t)$
- [x] A derivative, $y(t) = \frac{dx}{dt}$
- [ ] A square, $y(t) = x(t)^2$

::: explanation
Convolution and differentiation are both linear and time-invariant, but a square is not linear.
:::

## A system that squares its input is linear. {type=truefalse id=square tags=systems}

```answer
value: false
```

::: explanation
Doubling the input of a squaring system multiplies the output by four, so it is not linear.
:::

## Which property does $x(t - t_0)$ having the transform $e^{-j\omega t_0} X(\omega)$ show? {type=short id=shift tags=systems}

```answer
accept: ["time shift", "time-shift", "shift"]
```

::: explanation
A delay in time multiplies the transform by a phase factor, which is the time-shift property.
:::
