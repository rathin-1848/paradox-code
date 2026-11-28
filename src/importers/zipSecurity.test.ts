import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateZipEntryMeta,
  ZIP_MAX_FILES,
  ZIP_MAX_SINGLE_FILE_BYTES,
  ZIP_MAX_TOTAL_BYTES,
} from './zipImporter';

test('validateZipEntryMeta rejects path traversal and ZIP bombs', () => {
  assert.equal(validateZipEntryMeta('src/index.html', 1024, 0, 0), 'src/index.html');
  assert.throws(() => validateZipEntryMeta('../../etc/passwd', 100, 0, 0), /Unsafe path traversal/);
  assert.throws(
    () => validateZipEntryMeta('huge.bin', ZIP_MAX_SINGLE_FILE_BYTES + 1, 0, 0),
    /exceeds maximum allowed file size/
  );
  assert.throws(
    () => validateZipEntryMeta('bomb.txt', 1024, ZIP_MAX_TOTAL_BYTES, 0),
    /possible ZIP bomb/
  );
  assert.throws(
    () => validateZipEntryMeta('extra.txt', 10, 0, ZIP_MAX_FILES),
    /maximum allowed file count/
  );
});
