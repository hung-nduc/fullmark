# The renderer's fixture

A paragraph with *emphasis*, **strong text**, ~~struck~~ words, `inline code`, a [link to a page](https://example.com/page), an autolink <https://example.com/auto>, a [jump](#section) inside the page and an image ![a chart](assets/chart.png). It is long enough to be wrapped at a narrow width, and it ends with a hard break  
and a second line.

## Second level

### Third level

#### Fourth level

- A bullet that is long enough to wrap onto a second line when the terminal is narrow
- A second bullet with `code` in it
  - A nested bullet
  - Another nested bullet
- A third bullet

3. An ordered list that starts at three
4. And goes on

- A loose list

- Its items are set apart

> A block quote of one paragraph, long enough to wrap when the terminal is narrow.
>
> > A quote inside a quote.

| Key | Meaning |
|---|---|
| `a` | The first, short |
| `bb` | The second, which is long enough that its cell must wrap when the table is drawn to a narrow width |

| Alpha | Bravo | Charlie | Delta |
|---|---|---|---|
| aaaaaaaaaaaaaaaaaaaa | bbbbbbbbbbbbbbbbbbbb | cccccccccccccccccccc | dddddddddddddddddddd |
| one | two | three | four |

---

```python
def total(xs):
    # the sum
    return sum(x * 2 for x in xs) + 1  # "two"
```

```text
plain text, as it is
  indented
```

```quiz-example
## A question {type=single}

- [x] yes
```

Vietnamese stays whole: Ước lượng và đánh giá, chữ ký.

<div>raw html block</div>

### A heading with `code` in it, and more words after

| Name | Note | Extra |
| --- | --- | --- |
| `a` | A note long enough that its cell wraps when the table is drawn to a narrow width, over several lines | |
