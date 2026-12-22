# Mathematics of OBSERVER

## 1. Probability Representation

Each unresolved property $X$ of a world object stores a discrete probability distribution over valid states $\{x_1, \dots, x_n\}$:

$$p_i \ge 0, \qquad \sum_{i=1}^n p_i = 1$$

Normalization divides every weight by $\sum_j w_j$. If all weights fall to zero under hard constraints, the Contradiction Engine is invoked.

## 2. Shannon Entropy

Uncertainty is quantified in bits using Shannon entropy:

$$H(X) = -\sum_{i:\, p_i > 0} p_i \log_2(p_i)$$

- $H(X) = 0$: Completely determined (observed/anchored).
- $H(X) = \log_2(n)$: Maximum uncertainty (uniform distribution over $n$ states).

Object entropy is the mean entropy across all properties of that object. Regional entropy is the mean across all objects in a spatial chunk.

## 3. Bayesian Updating

When indirect or instrumental evidence $B$ is collected (e.g., smoke behind a mountain, acoustic water behind a wall, weighing a closed box):

$$P(A_i \mid B) = \frac{P(B \mid A_i) P(A_i)}{\sum_j P(B \mid A_j) P(A_j)}$$

Hard constraints set $P(B \mid A_i) = 0$ for incompatible states. Soft constraints scale weights without completely eliminating low-probability alternatives.

## 4. Seeded Determinism

All stochastic collapses use a 32-bit Mulberry32 PRNG seeded from an FNV-1a hash of `(universeSeed, timelineId, objectId, propertyName, eventSequence)`. Replaying the same seed and authoritative event history reproduces identical outcomes.

## 5. Reality Decay

For an unanchored property after observation ends at $t_0$ with elapsed unobserved time $\Delta t = t - t_0$:

- $0 \le \Delta t < \tau_{\text{stable}}$: Stability remains at 1.0 (default $\tau_{\text{stable}} = 10\text{s}$ or hidden law value).
- $\tau_{\text{stable}} \le \Delta t < \tau_{\text{drift}}$: Uncertainty accumulates linearly/exponentially based on hidden law modifiers.
- $\tau_{\text{drift}} \le \Delta t < \tau_{\text{regen}}$: Unrecorded properties widen their distributions and may shift.
- $\Delta t \ge \tau_{\text{regen}}$: Eligible unanchored properties return to `PROBABILISTIC` and may be re-collapsed on the next observation.

Independent observer count $k$, observation duration $d$, recorded evidence, and supporting-object dependencies increase effective stability.

## 6. Safe Formula Parser

In the Scientific Notebook, players may test hypotheses such as `17 * (1 - 0.1 * observers)` or `log2(states) * entropy`. Expressions are parsed by a restricted recursive-descent parser supporting `+ - * / ^ ( )`, numeric literals, known measurement variables, and pure functions (`sin`, `cos`, `exp`, `log`, `log2`, `sqrt`, `abs`, `min`, `max`). No `eval` or dynamic code execution is ever used.
