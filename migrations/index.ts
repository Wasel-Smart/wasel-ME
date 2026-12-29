import * as migration_20261218_081626 from './20261218_081626';
import * as migration_20261224_133436_row_ids from './20261224_133436_row_ids';

export const migrations = [
  {
    up: migration_20261218_081626.up,
    down: migration_20261218_081626.down,
    name: '20261218_081626',
  },
  {
    up: migration_20261224_133436_row_ids.up,
    down: migration_20261224_133436_row_ids.down,
    name: '20261224_133436_row_ids'
  },
];
