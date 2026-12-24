#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <AVFAudio/AVFAudio.h>

@interface StageController : UIViewController <WKNavigationDelegate>
@property(nonatomic,strong) WKWebView *web;
@end

@implementation StageController
- (BOOL)prefersStatusBarHidden { return YES; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return UIInterfaceOrientationMaskLandscape; }
- (void)loadView {
    WKWebViewConfiguration *config = [[WKWebViewConfiguration alloc] init];
    config.allowsInlineMediaPlayback = YES;
    config.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
    config.allowsAirPlayForMediaPlayback = NO;
    config.allowsPictureInPictureMediaPlayback = NO;
    _web = [[WKWebView alloc] initWithFrame:CGRectZero configuration:config];
    _web.navigationDelegate = self;
    _web.backgroundColor = UIColor.blackColor;
    _web.opaque = NO;
    _web.scrollView.bounces = NO;
    _web.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
    _web.allowsLinkPreview = NO;
    self.view = _web;
    [self openStage];
}
- (NSURL *)entry {
    return [NSBundle.mainBundle URLForResource:@"index" withExtension:@"html" subdirectory:@"WebAssets"];
}
- (void)openStage {
    NSURL *entry = [self entry];
    [_web loadFileURL:entry allowingReadAccessToURL:entry.URLByDeletingLastPathComponent];
}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))handler {
    NSURL *url = action.request.URL;
    BOOL local = action.targetFrame.isMainFrame && url.isFileURL &&
        [url.URLByStandardizingPath.path isEqualToString:[self entry].URLByStandardizingPath.path];
    handler(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    [self openStage];
}
@end

@interface VenueScene : UIResponder <UIWindowSceneDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation VenueScene
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
    if (![scene isKindOfClass:UIWindowScene.class]) return;
    self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    self.window.rootViewController = [[StageController alloc] init];
    [self.window makeKeyAndVisible];
}
- (void)sceneDidEnterBackground:(UIScene *)scene {
    StageController *root = (StageController *)self.window.rootViewController;
    [root.web evaluateJavaScript:@"window.concert?.suspend()" completionHandler:nil];
}
- (void)sceneDidBecomeActive:(UIScene *)scene {
    UIApplication.sharedApplication.idleTimerDisabled = YES;
}
- (void)sceneWillResignActive:(UIScene *)scene {
    UIApplication.sharedApplication.idleTimerDisabled = NO;
}
@end

@interface VenueApp : UIResponder <UIApplicationDelegate>
@end
@implementation VenueApp
- (BOOL)application:(UIApplication *)app didFinishLaunchingWithOptions:(NSDictionary *)options {
    [[AVAudioSession sharedInstance] setCategory:AVAudioSessionCategoryPlayback error:nil];
    return YES;
}
@end

int main(int argc, char *argv[]) {
    @autoreleasepool {
        return UIApplicationMain(argc, argv, nil, NSStringFromClass(VenueApp.class));
    }
}
