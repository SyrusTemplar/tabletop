Place your custom .map map initialization files in this folder and list their filenames inside maps/index.json for static hosting.
Each .map file can define:
  ROOM_NAME=<Title of the room>
  GRID_COLS=<Number of columns, e.g. 30 (labeled A, B, C...)>
  GRID_ROWS=<Number of rows/lines, e.g. 30 (labeled 1, 2, 3...)>
  SQUARE_DPI=<Pixels per square / map DPI scale, e.g. 70>
  UNITS_PER_SQUARE=<Units represented by each square cell, e.g. 5>
  UNIT_TYPE=<Optional measurement unit string, e.g. ft or m>
  GRID_SNAP=<1 to bind tokens to grid squares (default), 0 for free positioning>
  GRID_COLOR=<Hex color, e.g. #e2e8f0>
  GRID_OPACITY=<0 to 0.85, e.g. 0.28>
  BATTLEMAP_URL=<Remote https:// image URL or relative images/... asset path>
  PLAYERTOKEN=<Name> | <OptionalPlayerName> | <ImageURL> | <Size 1-4> | <ChessCoord e.g. E6> | <HexColor> | <Conditions> | <InitMod> | <Notes>
  ENEMYTOKEN=<Name> | <ImageURL> | <Size 1-4> | <ChessCoord e.g. E6> | <HexColor> | <Conditions> | <InitMod> | <Notes>
  TOKEN=<Name> | <ImageURL> | <Size 1-4> | <ChessCoord e.g. E6> | <HexColor> | <Optional Number> | <Notes>
  AMBIENCE1=<SourceURL> | <Volume 0-100> | <Loop 1=on,0=off> | <AutoPlay 1=play,0=wait> | <Optional Title>
  AMBIENCE2=<SourceURL> | <Volume 0-100> | <Loop 1=on,0=off> | <AutoPlay 1=play,0=wait> | <Optional Title>
  AMBIENCE3=<SourceURL> | <Volume 0-100> | <Loop 1=on,0=off> | <AutoPlay 1=play,0=wait> | <Optional Title>

You can also configure a board live in the Map Tools panel and click "Download .map" to generate a file ready to drop into this folder.
