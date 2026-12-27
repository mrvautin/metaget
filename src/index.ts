import { parse, type DefaultTreeAdapterTypes } from 'parse5';

export type MetaData = Record<string, string>;

export interface FetchOptions {
    /** Extra request headers. A `User-Agent` of "request" is sent unless you set your own. */
    headers?: Record<string, string | undefined>;
    /** Milliseconds to wait for the whole request. Defaults to 5000. Use 0 for no limit. */
    timeout?: number;
}

/** `error` is a code such as "ENOTFOUND", or null when the request worked. */
export type FetchCallback = (error: string | null, data: MetaData) => void;

const DEFAULT_TIMEOUT = 5000;
const DEFAULT_USER_AGENT = 'request';

export function fetch(uri: string | URL, options?: FetchOptions | null): Promise<MetaData>;
export function fetch(uri: string | URL, callback: FetchCallback): Promise<void>;
export function fetch(uri: string | URL, options: FetchOptions | null | undefined, callback: FetchCallback): Promise<void>;
export async function fetch(
    uri: string | URL,
    optionsOrCallback?: FetchOptions | FetchCallback | null,
    maybeCallback?: FetchCallback
): Promise<MetaData | void> {
    const callback = typeof optionsOrCallback === 'function' ? optionsOrCallback : maybeCallback;
    const options = typeof optionsOrCallback === 'function' ? {} : optionsOrCallback ?? {};

    let data: MetaData = {};
    let error: string | null = null;
    try{
        data = parseMeta(await getHtml(uri, options));
    }catch(ex){
        error = errorCode(ex);
    }

    if(callback){
        return callback(error, data);
    }
    if(error){
        // Rejects with the code itself, not an Error, as it always has
        throw error;
    }
    return data;
}

async function getHtml(uri: string | URL, options: FetchOptions): Promise<string> {
    const url = new URL(uri);
    const headers = new Headers({ 'User-Agent': DEFAULT_USER_AGENT });

    // The built-in fetch refuses URLs containing credentials, so send them as a header
    if(url.username || url.password){
        const credentials = `${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`;
        headers.set('Authorization', `Basic ${Buffer.from(credentials).toString('base64')}`);
        url.username = '';
        url.password = '';
    }

    for(const [name, value] of Object.entries(options.headers ?? {})){
        if(value !== undefined){
            headers.set(name, value);
        }
    }

    const timeout = options.timeout ?? DEFAULT_TIMEOUT;
    const response = await globalThis.fetch(url, {
        headers,
        signal: timeout > 0 ? AbortSignal.timeout(timeout) : undefined
    });

    // Error pages have always given an empty result rather than an error
    if(!response.ok){
        await response.body?.cancel();
        return '';
    }
    return response.text();
}

function parseMeta(html: string): MetaData {
    const metaData: MetaData = {};
    // Uses a stack, not recursion, so deeply nested pages can't overflow it
    const stack: DefaultTreeAdapterTypes.Node[] = [parse(html)];

    for(let node = stack.pop(); node; node = stack.pop()){
        if('tagName' in node && node.tagName === 'meta'){
            const attributes = new Map(node.attrs.map(({ name, value }) => [name, value]));
            const content = attributes.get('content');
            for(const key of [attributes.get('property'), attributes.get('name')]){
                if(key && content){
                    metaData[key] = content;
                }
            }
        }

        const children = 'content' in node ? node.content.childNodes : 'childNodes' in node ? node.childNodes : [];
        for(let i = children.length - 1; i >= 0; i--){
            stack.push(children[i]!);
        }
    }
    return metaData;
}

/** Finds the error code, keeping the codes that earlier versions returned. */
function errorCode(ex: unknown): string | null {
    const { name, code, cause } = ex as { name?: string; code?: unknown; cause?: { code?: unknown; message?: string } };
    if(name === 'TimeoutError'){
        return 'ETIMEDOUT';
    }

    const found = cause?.code ?? code;
    if(found === 'UND_ERR_SOCKET'){
        return 'ECONNRESET';
    }
    if(found === 'UND_ERR_CONNECT_TIMEOUT'){
        return 'ETIMEDOUT';
    }
    if(cause?.message === 'bad port'){
        return 'ERR_BAD_PORT';
    }
    // Failures with no code, such as a redirect loop, give an empty result
    return typeof found === 'string' ? found : null;
}

export default { fetch };
