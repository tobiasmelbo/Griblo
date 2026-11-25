/** The game's own Python files, by name, so levels can show them as tabs. */
import initSrc from '../../python/griblo/__init__.py?raw';
import coreSrc from '../../python/griblo/_core.py?raw';
import entitySrc from '../../python/griblo/entity.py?raw';
import errorsSrc from '../../python/griblo/errors.py?raw';
import golemSrc from '../../python/griblo/golem.py?raw';
import gribloSrc from '../../python/griblo/griblo.py?raw';
import guardSrc from '../../python/griblo/guard.py?raw';
import hilbertSrc from '../../python/griblo/hilbert.py?raw';
import worldSrc from '../../python/griblo/world.py?raw';
import runnerSrc from '../../python/_griblo_runner.py?raw';
import completeSrc from '../../python/_griblo_complete.py?raw';

export const LIB_FILES: Record<string, string> = {
  '__init__.py': initSrc,
  '_core.py': coreSrc,
  'entity.py': entitySrc,
  'errors.py': errorsSrc,
  'golem.py': golemSrc,
  'griblo.py': gribloSrc,
  'guard.py': guardSrc,
  'hilbert.py': hilbertSrc,
  'world.py': worldSrc,
};

export const RUNNER_SRC = runnerSrc;
export const COMPLETE_SRC = completeSrc;

/** Module names a player file must not shadow. */
export const RESERVED_MODULES = new Set(['griblo', '_griblo_runner', '_griblo_bridge', '_griblo_complete', 'js', 'pyodide', 'jedi', 'parso']);
