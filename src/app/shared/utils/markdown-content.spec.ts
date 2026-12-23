import { addCodeCopyButtons } from './markdown-content';

describe('Markdown query and template copy buttons', () => {
    for (const language of ['kusto', 'kql', 'plaintext', 'sql']) {
        it(`adds a copy button without changing ${language} content`, () => {
            const content = 'requests\n| where duration &lt; 100\n';
            const template = document.createElement('template');
            template.innerHTML = addCodeCopyButtons(`<pre><code class="language-${language}">${content}</code></pre>`);

            expect(template.content.querySelectorAll('[data-copy-code]').length).toBe(1);
            expect(template.content.querySelector('pre code')?.textContent).toBe('requests\n| where duration < 100\n');
        });
    }

    it('leaves unmarked explanatory text unchanged', () => {
        const html = '<pre><code class="language-text">Example only</code></pre>';
        expect(addCodeCopyButtons(html)).toBe(html);
    });
});
