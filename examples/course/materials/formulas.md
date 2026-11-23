# Formula sheet

A sinusoid $x(t) = A\sin(2\pi f t + \varphi)$ repeats every $T = \dfrac{1}{f}$ seconds, and its angular frequency is $\omega = 2\pi f$.

| Quantity | Symbol | Unit |
| --- | --- | --- |
| Frequency | $f$ | hertz (Hz) |
| Period | $T$ | second (s) |
| Angular frequency | $\omega$ | radian per second (rad/s) |

The Fourier transform of a signal $x(t)$ is
$$X(f) = \int_{-\infty}^{\infty} x(t)\, e^{-j 2\pi f t}\, dt.$$

A convolution in time is a product in frequency: $\mathcal{F}\{x * h\} = X(f)\,H(f)$.
