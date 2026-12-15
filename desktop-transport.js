const { createInterface } = require('node:readline');
const { randomUUID } = require('node:crypto');

function connectBridge(child, receive, stopped) {
    const pending = new Map();
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        for (const entry of pending.values()) entry.finish(null);
        stopped();
    };
    child.once('error', close);
    child.once('close', close);
    child.stdin.on('error', close);
    child.stderr.resume();
    createInterface({ input: child.stdout }).on('line', line => {
        let message;
        try { message = JSON.parse(line); } catch (_) { return; }
        if (!message || typeof message !== 'object') return;
        const entry = message.type === 'response' && pending.get(message.id);
        if (!entry) {
            if (!message.id?.startsWith?.('private:')) receive(message);
        } else if (!message.pending || !entry.waitForCompletion) {
            entry.finish(message);
        } else {
            entry.onPending?.(message);
        }
    });

    return {
        send(request, password) {
            if (!closed) child.stdin.write(JSON.stringify({ ...request, password }) + '\n');
        },
        request(request, password, { timeout = 45000, waitForCompletion = false, onPending, onID, signal } = {}) {
            if (closed || signal?.aborted) return Promise.resolve(null);
            const id = 'private:' + randomUUID();
            return new Promise(resolve => {
                const finish = result => {
                    clearTimeout(timer);
                    signal?.removeEventListener('abort', abort);
                    pending.delete(id);
                    resolve(result);
                };
                const abort = () => finish(null);
                const timer = setTimeout(() => finish(null), timeout);
                timer.unref();
                pending.set(id, { finish, waitForCompletion, onPending });
                signal?.addEventListener('abort', abort, { once: true });
                onID?.(id);
                this.send({ ...request, id }, password);
            });
        },
    };
}
module.exports = { connectBridge };
