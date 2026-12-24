#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>

// Linked only to the Simulator binary by the smoke-test workflow.
@interface StageProbe : NSObject
@end

@implementation StageProbe
+ (void)load {
    dispatch_async(dispatch_get_main_queue(), ^{
        [NSTimer scheduledTimerWithTimeInterval:1 repeats:YES block:^(NSTimer *timer) {
            for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
                if (![scene isKindOfClass:UIWindowScene.class]) continue;
                for (UIWindow *window in ((UIWindowScene *)scene).windows) {
                    if (![window.rootViewController.view isKindOfClass:WKWebView.class]) continue;
                    WKWebView *web = (WKWebView *)window.rootViewController.view;
                    [web evaluateJavaScript:
                        @"(()=>{if (document.querySelector('#boot.failed')) return 'FAIL '+document.getElementById('bootPhase').innerText;"
                         "if (document.getElementById('boot') || !window.concert) return 'Loading '+document.title+' '+document.getElementById('bootPhase')?.innerText;"
                         "if(innerWidth<innerHeight)return 'FAIL portrait';"
                         "if(!window.probe){document.querySelector('#packButton').click();"
                         "if(!document.querySelector('#pack[open]'))return 'FAIL import panel';"
                         "document.querySelector('#packBack').click();document.querySelector('[data-do=enter]').click();window.probe=1;}"
                         "if(document.querySelector('#scrub').valueAsNumber<.1)return 'Waiting for playback';"
                         "if(window.probe===1){document.querySelector('header [data-do=list]').click();window.probe=2;}"
                         "return document.querySelectorAll('button[data-part]').length===36?'PASS landscape, import panel, clock, 36 parts':'Waiting for list'})()"
                        completionHandler:^(id response, NSError *error) {
                            NSString *status = error ? error.localizedDescription : [response description];
                            NSString *file = [NSHomeDirectory() stringByAppendingPathComponent:@"Documents/result.txt"];
                            [status writeToFile:file atomically:YES encoding:NSUTF8StringEncoding error:nil];
                            if ([status hasPrefix:@"PASS"] || [status hasPrefix:@"FAIL"]) [timer invalidate];
                        }];
                    return;
                }
            }
        }];
    });
}
@end
