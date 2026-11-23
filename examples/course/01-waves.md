---
title: "Paper 1: Waves and signals"
description: |
  Periods, frequencies and what a signal looks like in time. Two parts, a reading passage and a formula sheet.
id: waves
profile: exam
materials: [materials/formulas.md]
tags: [signals]
---

# Part 1: Periods and frequencies {id=periods}

Use the formula sheet. Answer every question.

## A signal repeats every $T = 0.5$ s. What is its frequency, in hertz? {type=numeric id=freq tags=periodic points=2}

```answer
value: 2
tolerance: 0.001
```

::: explanation
The frequency is the inverse of the period, so $f = 1 / 0.5 = 2$ Hz.
:::

## Which statement about a sinusoid is true? {type=single id=sinusoid tags=periodic}

- [ ] Its period grows when its frequency grows
- [x] Its period is the inverse of its frequency
- [ ] Its frequency is measured in seconds
- [ ] It never repeats

::: explanation
A sinusoid repeats every $T = 1/f$ seconds, so a higher frequency means a shorter period.
:::

## The angular frequency of a 5 Hz sinusoid is $2\pi \cdot 5$ rad/s. {type=truefalse id=omega tags=periodic}

```answer
value: true
```

::: explanation
Angular frequency is $\omega = 2\pi f$, so a 5 Hz sinusoid has $\omega = 10\pi$ rad/s.
:::

# Part 2: Reading a signal {id=reading}

Read the text, then answer the questions that follow.

::: passage
A microphone records a steady note. The recording is a sinusoid with a peak value of 3 volts that repeats 200 times in one second. A second note, played an octave higher, repeats 400 times in one second.
:::

## What is the frequency of the first note, in hertz? {type=numeric id=first-note tags=reading}

```answer
value: 200
tolerance: 0.5
```

::: explanation
The recording repeats 200 times each second, which is a frequency of 200 hertz.
:::

## Which of these describe the second note? {type=multi id=second-note tags=reading points=2}

- [x] Its frequency is 400 Hz
- [x] Its period is shorter than the first note's period
- [ ] Its period is longer than the first note's period
- [ ] Its peak value must be 6 volts

::: explanation
Doubling the frequency to 400 Hz halves the period, and the text says nothing about its peak value.
:::

## The period of the second note is [[0.0025|2.5 ms]] seconds. {type=blanks id=second-period tags=reading}

::: explanation
The period is the inverse of the frequency, so $1/400 = 0.0025$ seconds, or 2.5 milliseconds.
:::

## Which unit measures the frequency? {type=single id=unit tags=reading}

- [ ] Volt
- [ ] Second
- [ ] Radian
- [x] Hertz

::: explanation
Frequency counts repetitions each second, and its unit is the hertz.
:::
