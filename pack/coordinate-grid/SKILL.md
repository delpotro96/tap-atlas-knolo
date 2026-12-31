# Coordinate grid: recover a logical tile from CSS client coordinates

Use the pointer's clientX/clientY and the canvas content rectangle measured in the same browser viewport. This pack supports an axis-aligned, borderless, padding-free content box and a centered contain layout. Subtract the content origin and the centered margins; divide by the display scale to obtain logical board coordinates. A grid tile uses zero-based column and row. An interior boundary belongs to the tile on its right or below. The right and bottom board edges do not belong to a tile.

Do not multiply client coordinates by devicePixelRatio. A backing bitmap may be larger or smaller than its CSS rectangle and may be rounded. If the recorded unit or transform is unknown, abstain rather than guess. This is geometry, not a hit claim about a specific game or device.

Diagnostic: coordinates. Example: rect [16,24,320,240], logical board 640x360, grid 4x3 and client point [96,114] give tile [1,1]. At DPR 3 the same point and CSS layout still give [1,1].
