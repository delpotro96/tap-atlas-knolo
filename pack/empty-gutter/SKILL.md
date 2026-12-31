# Empty gutter: distinguish a missed tap from a clamped target

A centered contain renderer fills one canvas dimension and keeps the board's aspect ratio. The other dimension may have two empty margins. Test the pointer against the displayed board rectangle before computing a tile. A point in either letterbox or pillarbox gutter is a MISS, not an edge tile. A point outside the canvas is also a MISS; preserve which of those two observations occurred.

Diagnostic: bars. Example: a 640x360 board in a 320x240 CSS canvas has 30px of empty space above and below. For a canvas at [16,24] a client Y of 53.5 is still in the gutter, 54 enters the first row, and 234 is outside the displayed board.
