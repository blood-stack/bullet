# Catalog check authoring

The first attempt to generate the adjacent game checks stopped at a Python syntax error. Nested quotes around the CSS attribute selector ended the generated string. The check files had not been changed. Verify the diff and use a literal patch before running the expected failing inventory test.

The lookup “Python syntax error nested quotes in generated CSS selector” found local-nested-language-literal-emission. The diff confirmed only the plan changed. Use direct test source and check its syntax with Node.

Node parsed the checks. The inventory test first failed for the missing Bullet link. Adding the section and updating the index made both inventory cases pass. The catalog browser checks passed for the phone, desktop and WebGL fallback.
