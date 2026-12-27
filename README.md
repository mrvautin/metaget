# metaget

A Node.js module to fetch HTML meta tags (including Open Graph) from a remote URL

[![Github stars](https://img.shields.io/github/stars/mrvautin/metaget.svg?style=social&label=Star)](https://github.com/mrvautin/metaget)

[![Actions Status](https://github.com/mrvautin/metaget/workflows/metaget-tests/badge.svg)](https://github.com/mrvautin/metaget/actions)

## Installation

```
npm install metaget --save
```

Requires Node.js 18 or later. TypeScript types are included.

## Usage

Load it with either `require` or `import`:
``` javascript
const metaget = require('metaget');
// or
import metaget from 'metaget';
```

Promise:
``` javascript
const metaget = require('metaget');
try{
    const metaResponse = await metaget.fetch('https://wordpress.com');
    console.log('metaResponse', metaResponse);
}catch(ex){
    console.log('Fail', ex);
}
```

Callback:
``` javascript
const metaget = require('metaget');
metaget.fetch('https://wordpress.com', (err, metaResponse) => {
    if(err){
        console.log(err);
    }else{
        console.log(metaResponse);
    }
});
```

Response will be an Object containing all the meta tags from the URL. All tags are output in the example above. Some tags with illegal characters can be accessed by:

``` javascript
metaResponse['og:title'];
```

## Options

It's possible to set any HTTP headers in the request. This can be done by specifying them as options in the call. If no options are provided the only default header is a User-Agent of "request".

This is how you would specify a "User-Agent" of a Google Bot:

``` javascript
try{
    const metaResponse = await metaget.fetch('https://wordpress.com', { headers: { 'User-Agent': 'Googlebot' } });
    console.log('metaResponse', metaResponse);
}catch(ex){
    console.log('Fail', ex);
}
```

Requests time out after 5 seconds. Change this with `timeout`, in milliseconds (`0` means no limit):

``` javascript
const metaResponse = await metaget.fetch('https://wordpress.com', { timeout: 10000 });
```

## Errors

Failed requests reject with (or pass to the callback) an error code string such as `ENOTFOUND` or `ETIMEDOUT`. Pages that respond with an error status, such as a 404, return an empty Object.

## Contributing

1. Fork it!
2. Create your feature branch: `git checkout -b my-new-feature`
3. Commit your changes: `git commit -am 'Add some feature'`
4. Push to the branch: `git push origin my-new-feature`
5. Submit a pull request :D
