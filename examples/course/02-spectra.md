---
title: "Paper 2: Spectra and the Fourier transform"
description: |
  What the Fourier transform shows. No parts: one list of questions, with a picture and some maths.
id: spectra
profile: exam
materials: [materials/formulas.md]
tags: [fourier]
---

## The picture shows the spectrum of a signal. At which frequency is the strongest component? {type=single id=strongest tags=spectrum}

![A spectrum with two bars: a tall one at 50 Hz and a shorter one at 150 Hz](assets/spectrum.svg)

- [ ] At 150 Hz
- [x] At 50 Hz
- [ ] At 0 Hz
- [ ] At 100 Hz

::: explanation
The bar at 50 Hz is the tallest in the picture, so that is the strongest component.
:::

## How many sinusoids does the spectrum in the picture show? {type=numeric id=count tags=spectrum}

```answer
value: 2
```

::: explanation
Each bar is one sinusoidal component, and the picture shows two bars: one at 50 Hz and one at 150 Hz.
:::

## The Fourier transform of $x(t)$ is $X(f) = \int x(t)\, e^{-j 2\pi f t}\, dt$. Which statement is true? {type=single id=meaning tags=fourier}

- [ ] It shows how a signal changes with time only
- [ ] It removes the noise from a signal
- [x] It shows which frequencies a signal contains
- [ ] It makes every signal periodic

::: explanation
The transform turns a signal in time into its content at each frequency, and it changes neither noise nor period.
:::

## A convolution in time is a product in frequency. {type=truefalse id=convolution tags=fourier}

```answer
value: true
```

::: explanation
The Fourier transform turns a convolution of two signals into the product of their transforms.
:::

## Which transform turns a convolution in time into a product? {type=short id=which-transform tags=fourier}

```answer
accept: ["fourier transform", "fourier", "laplace transform"]
```

::: explanation
Both the Fourier and the Laplace transforms turn convolution in time into a product.
:::

## A signal that lasts only a short time has a spectrum that is [[wide|broad|spread out]]. {type=blanks id=wide tags=fourier}

::: explanation
A short signal changes quickly, so it needs many frequencies, and its spectrum spreads out widely.
:::
