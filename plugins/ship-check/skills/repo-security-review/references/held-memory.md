# Measure the memory a held record costs

Step 3, item 9 sends you here: an entry point keeps something from a request
after it responds, and one caller can create many of those records. Hard rules
1, 2 and 4 still apply: every request goes to the process you started on
127.0.0.1, and every probe file goes under your scratch directory.

1. Find the entry point's body limit, and a field it parses but never keeps (or
   an extra field it ignores).
2. Start the process so you can force a garbage collection and read the live
   heap.
   - Node: add `--inspect=127.0.0.1:<second free port>` to the start command,
     and check that port with the `lsof` command from Step 3, item 7, as well.
     From a probe script, call `HeapProfiler.collectGarbage` and then
     `Runtime.getHeapUsage` over the WebSocket that
     `http://127.0.0.1:<second port>/json/list` names.
   - Other runtimes: their equivalent way to collect garbage and read the heap.
   - Where the runtime has none, read `ps -o rss= -p <pid>` after 10 idle
     seconds, and say so on the finding's Evidence line.
3. Collect garbage and read the heap. Send 300 minimal requests that each
   create a held record. Collect garbage and read the heap again.
   (after − before) / 300 is the cost per record. When a rate limit refuses
   some of the 300, divide by the number that created a record, and say so.
4. Stop the process, start a fresh one the same way, and repeat step 3 with each
   request padded by the unused field to just under the body limit. When the
   entry point accepts a compressed body (`Content-Encoding: gzip`), run once
   more with the padded body compressed, and report the bytes held per byte sent.
5. Compare the two costs per record:
   - When the padded cost exceeds the minimal cost by more than half the bytes
     the padding added, report a finding: each record keeps memory it never
     uses. Rate it from the measured bytes per record times the records one
     caller can hold under the default rate limits and expiry, and show that
     arithmetic.
   - Otherwise write a "Checked and found sound" line with both costs and the
     padding size.
6. List the probe script and its output under "Probe files", and stop both
   processes and both ports as Step 3's item 11 says.
