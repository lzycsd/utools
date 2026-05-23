var _hmt = _hmt || [];
(function () {
    var hm = document.createElement('script');
    hm.src = 'https://hm.baidu.com/hm.js?1d6c34c1bc067f5746a5fca18d1c24ab';
    var s = document.getElementsByTagName('script')[0];
    s.parentNode.insertBefore(hm, s);


    {
        var _hmt = _hmt || [];
        (function() {
            var hm = document.createElement('script');
            hm.src = 'https://hm.baidu.com/hm.js?00a5dfde1d0643650971fc0e4140de12';
            var s = document.getElementsByTagName('script')[0];
            s.parentNode.insertBefore(hm, s);
        })();
    }


    // Google Analytics代码
    var gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=G-TP0T64WC2D';

    gaScript.addEventListener('load', function () {
        window.dataLayer = window.dataLayer || [];

        function gtag() {
            dataLayer.push(arguments);
        }

        gtag('js', new Date());
        gtag('config', 'G-TP0T64WC2D');
    }, false);

    gaScript.addEventListener('error', function () {
        console.error('无法加载 Google Analytics 脚本文件！');
    }, false);

    document.head.appendChild(gaScript);
})();

window.onload = function () {
    if (window.location.pathname === '/' || window.location.pathname === '/jsononline' || window.location.pathname === '/jsononline/') {
        if (document.documentElement.classList.contains('format-fullscreen')) {
            // console.log('no ad');
            return;
        }
    }
    setTimeout(() => {
        loadJavaScriptFile('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
    }, 500);
};
    