export default {
  plugins: [{
    name: 'workspace-fixture',
    transformIndexHtml(html, context) {
      return context.originalUrl === '/fixture'
        ? html.replace('id="root"', 'id="fixture"').replace('/src/main.jsx', '/e2e/mount.jsx')
        : html;
    },
  }],
};
