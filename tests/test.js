const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const metaget = require('..');

const PAGE = `<html><head>
    <!-- <meta name="comment" content="no"> -->
    <script>const a = '<meta name="script" content="no">';</script>
    <meta charset="utf-8">
    <meta name="description" content="Fish &amp; chips">
    <meta property="og:type" content="website">
    <meta name="empty" content="">
</head></html>`;
const EXPECTED = { description: 'Fish & chips', 'og:type': 'website' };

let server;
let url;

before(async () => {
    server = http.createServer((req, res) => {
        if(req.url === '/headers'){
            const { 'user-agent': agent, authorization = 'none' } = req.headers;
            return res.end(`<meta name="agent" content="${agent}"><meta name="auth" content="${authorization}">`);
        }
        if(req.url === '/redirect'){
            return res.writeHead(302, { location: '/' }).end();
        }
        if(req.url === '/missing'){
            return res.writeHead(404).end(PAGE);
        }
        if(req.url === '/reset'){
            return req.socket.destroy();
        }
        if(req.url === '/slow'){
            return;
        }
        res.end(PAGE);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
    server.closeAllConnections();
    server.close();
});

test('returns meta tags as a promise', async () => {
    assert.deepEqual(await metaget.fetch(url), EXPECTED);
});

test('returns meta tags to a callback', (t, done) => {
    metaget.fetch(url, (err, data) => {
        assert.equal(err, null);
        assert.deepEqual(data, EXPECTED);
        done();
    });
});

test('accepts options and a callback', (t, done) => {
    metaget.fetch(`${url}/headers`, { headers: { 'User-Agent': 'Googlebot' } }, (err, data) => {
        assert.equal(err, null);
        assert.equal(data.agent, 'Googlebot');
        done();
    });
});

test('sends "request" as the default User-Agent', async () => {
    assert.equal((await metaget.fetch(`${url}/headers`)).agent, 'request');
});

test('sends credentials from the URL', async () => {
    const { auth } = await metaget.fetch(`${url.replace('//', '//user:p%40ss@')}/headers`);
    assert.equal(auth, `Basic ${Buffer.from('user:p@ss').toString('base64')}`);
});

test('follows redirects', async () => {
    assert.deepEqual(await metaget.fetch(`${url}/redirect`), EXPECTED);
});

test('returns an empty result for error pages', async () => {
    assert.deepEqual(await metaget.fetch(`${url}/missing`), {});
});

test('rejects with an error code string', async () => {
    const codeFrom = (...args) => metaget.fetch(...args).then(() => 'no error', (ex) => ex);
    assert.equal(await codeFrom('http://metaget.invalid'), 'ENOTFOUND');
    assert.equal(await codeFrom('not a url'), 'ERR_INVALID_URL');
    assert.equal(await codeFrom(`${url}/reset`), 'ECONNRESET');
    assert.equal(await codeFrom(`${url}/slow`, { timeout: 50 }), 'ETIMEDOUT');
});

test('passes the error code to a callback', (t, done) => {
    metaget.fetch('http://metaget.invalid', (err, data) => {
        assert.equal(err, 'ENOTFOUND');
        assert.deepEqual(data, {});
        done();
    });
});

test('can be imported from an ES module', async () => {
    const imported = await import('../dist/index.js');
    assert.equal(imported.fetch, metaget.fetch);
    assert.equal(imported.default.fetch, metaget.fetch);
});
