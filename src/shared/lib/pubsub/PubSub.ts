class PubSub extends EventTarget {
  private listenersMap: Map<any, any> = new Map();

  public subscribe(context: string, callback: (data: any) => void) {
    const eventListenerCallback = (evt: CustomEvent<any>) => {
      callback(evt.detail);
    };
    // @ts-ignore: Unreachable code error
    this.addEventListener(context, eventListenerCallback);
    this.listenersMap.set(callback, eventListenerCallback);
  }

  public unsubscribe(context: string, callback: (event: any) => void) {
    const eventListenerCallback = this.listenersMap.get(callback);
    this.removeEventListener(context, eventListenerCallback);
  }

  public publish(context: string, event?: any) {
    this.dispatchEvent(new CustomEvent(context, { detail: event }));
  }
}

const pubSub = new PubSub();

export { pubSub, PubSub };
