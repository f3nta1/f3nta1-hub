export function paintTux(context: CanvasRenderingContext2D) {
  const coat = new Path2D(
    'M138 13 C110 12 89 32 86 61 C84 77 86 88 78 104 C67 127 48 148 38 173 ' +
    'C29 194 29 217 42 224 C54 230 66 216 75 201 C77 241 100 264 138 265 ' +
    'C176 267 201 249 210 209 C219 222 232 232 242 222 C258 205 239 174 221 150 ' +
    'C203 125 190 104 187 76 C185 39 167 13 138 13 Z',
  )

  function fill(shape: string | Path2D, opacity = 1) {
    context.globalAlpha = opacity
    context.fill(typeof shape === 'string' ? new Path2D(shape) : shape)
  }

  // The face and belly stay bright. The outline, flippers and feet carry the silhouette.
  fill(
    'M104 218 C83 222 66 240 43 245 C26 250 17 264 26 274 C37 287 66 282 88 279 ' +
    'C114 276 133 263 134 251 C134 236 121 219 104 218 Z ' +
    'M176 224 C195 228 208 242 231 248 C250 254 259 267 249 278 C237 290 207 285 185 281 ' +
    'C160 277 145 262 148 250 C150 237 159 226 176 224 Z', 0.83,
  )
  context.globalCompositeOperation = 'destination-out'
  fill(coat)
  context.globalCompositeOperation = 'source-over'
  fill(coat, 0.11)
  context.globalAlpha = 0.92
  context.lineWidth = 8.5
  context.lineJoin = 'round'
  context.stroke(coat)
  fill(
    'M133 113 C109 107 93 133 87 160 C80 190 88 221 104 237 C115 249 127 252 143 252 ' +
    'C169 252 188 239 195 215 C203 190 192 147 172 125 C161 114 150 110 133 113 Z',
  )
  fill(
    'M102 74 C101 61 106 46 114 43 C126 39 134 54 133 69 C132 81 126 88 117 88 ' +
    'C109 88 103 83 102 74 Z M137 71 C136 56 142 42 152 41 C163 40 170 53 170 67 ' +
    'C170 81 163 89 153 89 C144 89 138 82 137 71 Z',
  )

  context.globalCompositeOperation = 'destination-out'
  fill(
    'M119 62 C125 61 129 68 128 75 C127 81 124 84 119 83 C114 83 111 78 112 71 Z ' +
    'M148 60 C154 59 159 65 159 73 C159 79 156 83 151 83 C145 83 142 78 142 71 Z ' +
    'M105 95 C109 86 122 82 133 81 C149 80 164 83 173 94 C176 99 170 106 159 111 ' +
    'C149 115 143 121 134 119 C122 116 113 113 108 108 C104 104 102 99 105 95 Z',
  )
  context.globalCompositeOperation = 'source-over'
  fill(
    'M109 97 C115 89 128 86 138 86 C151 86 162 89 169 96 C168 101 159 103 151 103 ' +
    'C141 102 136 101 130 102 C121 103 114 104 109 97 Z ' +
    'M119 107 C126 107 132 105 139 106 C147 108 152 108 157 106 C149 111 142 115 134 114 Z', 0.9,
  )
  context.globalAlpha = 1
}
