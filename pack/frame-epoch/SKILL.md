# Frame epoch: refuse stale geometry after rotation or resize

Capture the geometry identifier when the layout and board projection become effective. Stamp the pointer with the identifier for the geometry actually displayed when the event occurred. Only join observations with equal, known identifiers. Sequence numbers here refer to layout snapshots, not timestamp guesses or a claim that ordinary DOM pointer events carry an epoch automatically.

Diagnostic: epoch. If display epoch 10 produced the tap but the only rectangle is from epoch 11, return ABSTAIN. The input is insufficient to call the tap a hit or a miss. A second test with the same CSS coordinates and valid matching epochs can diagnose the new layout, but cannot retrospectively establish what happened in the old one.
