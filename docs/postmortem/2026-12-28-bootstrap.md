# Bootstrap checks on 2026-12-28

The mesh adaptation kept a call to the removed atlas helper in the cylinder cap. Blood reported an unbound round_v at mesh.blood:77 during the first workspace check. This prevented the core from compiling. Replace that call with the cap's own V coordinate and exercise both targets. The same check also encountered the expected missing ABI during test-first setup.

The GitHub wrapper rejected the exploratory --json flag. Its native repo view returned the canonical site name and public visibility. That probe made no remote changes. Memory searches for “blood unbound_name helper mesh” and “gh-axi repo view --json” found unrelated shell and quota notes, with no applicable fix. Use the full report stream for lookup because head can interrupt the producer.

Resolved. The simple cap coordinate restored the build. blood check and the release ABI test passed. Both the native replay and the Wasm release build ran, reaching the intentional opening-shot RED assertion. No global tool change was needed.
