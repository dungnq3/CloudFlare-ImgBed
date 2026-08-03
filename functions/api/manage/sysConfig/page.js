import { getDatabase } from '../../../utils/databaseAdapter.js';

export async function onRequest(context) {
    // 页面设置相关，GET方法读取设置，POST方法保存设置
    const {
        request, // same as existing Worker API
        env, // same as existing Worker API
        params, // if filename includes [id] or [[path]]
        waitUntil, // same as ctx.waitUntil in existing Worker API
        next, // used for middleware or to fetch assets
        data, // arbitrary space for passing data between middlewares
    } = context;

    const db = getDatabase(env);

    // GET读取设置
    if (request.method === 'GET') {
        const settings = await getPageConfig(db, env)

        return new Response(JSON.stringify(settings), {
            headers: {
                'content-type': 'application/json',
            },
        })
    }

    // POST保存设置
    if (request.method === 'POST') {
        const body = await request.json()
        const previousSettings = await getPageConfig(db, env)
        const settings = processAnnouncementInfo(body, previousSettings)

        // 写入数据库
        await db.put('manage@sysConfig@page', JSON.stringify(settings))

        return new Response(JSON.stringify(settings), {
            headers: {
                'content-type': 'application/json',
            },
        })
    }

}

export async function getPageConfig(db, env) {
    const settings = {}
    // 读取数据库中的设置
    const settingsStr = await db.get('manage@sysConfig@page')
    const settingsKV = settingsStr ? JSON.parse(settingsStr) : {}

    if (Number.isFinite(Number(settingsKV.announcementRefreshAt))) {
        settings.announcementRefreshAt = Number(settingsKV.announcementRefreshAt)
    }

    const config = []
    settings.config = config
    config.push(
        // 全局设置
        {
            id: 'siteTitle',
            label: 'Tiêu đề trang web',
            label_en: 'Site Title',
            placeholder: 'Sanyue ImgHub',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'siteIcon',
            label: 'Biểu tượng trang web',
            label_en: 'Site Icon',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'ownerName',
            label: 'Tên kho ảnh',
            label_en: 'Site Name',
            placeholder: 'Sanyue ImgHub',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'logoUrl',
            label: 'Logo kho ảnh',
            label_en: 'Site Logo',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'logoLink',
            label: 'Liên kết Logo',
            label_en: 'Logo Link',
            placeholder: 'https://github.com/MarSeventh/CloudFlare-ImgBed',
            tooltip: 'Liên kết khi nhấp vào Logo, để trống sẽ dùng liên kết GitHub mặc định',
            tooltip_en: 'URL to navigate when clicking the logo. Leave empty for default GitHub link',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'bkInterval',
            label: 'Khoảng thời gian chuyển nền',
            label_en: 'Background Interval',
            placeholder: '3000',
            tooltip: 'Đơn vị: mili giây (ms)',
            tooltip_en: 'Unit: milliseconds (ms)',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'bkOpacity',
            label: 'Độ trong suốt ảnh nền',
            label_en: 'Background Opacity',
            placeholder: '1',
            tooltip: 'Số thập phân từ 0 đến 1',
            tooltip_en: 'Decimal between 0 and 1',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'wallpaperEnabled',
            label: 'Kích hoạt hình nền',
            label_en: 'Enable Wallpaper',
            type: 'boolean',
            default: true,
            tooltip: 'Bật/tắt hình nền cho tất cả các trang. Khi tắt sẽ dùng nền màu đơn sắc',
            tooltip_en: 'Toggle background wallpaper across all pages. When off, a solid color background will be used',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        {
            id: 'urlPrefix',
            label: 'Tiền tố URL mặc định',
            label_en: 'Default URL Prefix',
            tooltip: 'Tiền tố URL tùy chỉnh, ví dụ: https://img.a.com/file/, để trống dùng tên miền hiện tại <br/> Áp dụng cho cả trang client và quản trị',
            tooltip_en: 'Custom URL prefix, e.g. https://img.a.com/file/. Leave empty to use current domain <br/> Applies to both client and admin',
            category: 'Cài đặt chung',
            category_en: 'Global Settings',
        },
        // Cài đặt phía client
        {
            id: 'announcement',
            label: 'Thông báo',
            label_en: 'Announcement',
            type: 'textarea',
            tooltip: 'Hỗ trợ thẻ HTML',
            tooltip_en: 'Supports HTML tags',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'showDirectorySuggestions',
            label: 'Tùy chọn thư mục',
            label_en: 'Directory Suggestions',
            type: 'boolean',
            default: true,
            tooltip: 'Hiển thị bộ chọn cây thư mục trên trang tải lên',
            tooltip_en: 'Show directory tree picker on upload page',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultUploadChannel',
            label: 'Loại kênh mặc định',
            label_en: 'Default Channel Type',
            type: 'select',
            options: [
                { label: 'Telegram', value: 'telegram' },
                { label: 'Cloudflare R2', value: 'cfr2' },
                { label: 'S3', value: 's3' },
                { label: 'Discord', value: 'discord' },
                { label: 'HuggingFace', value: 'huggingface' },
                { label: 'WebDAV', value: 'webdav' },
            ],
            placeholder: 'telegram',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultChannelName',
            label: 'Tên kênh mặc định',
            label_en: 'Default Channel Name',
            type: 'channelName',
            tooltip: 'Chỉ định tên kênh mặc định, cần chọn kênh tải lên trước',
            tooltip_en: 'Specify default channel name. Select upload channel first',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultUploadFolder',
            label: 'Thư mục tải lên mặc định',
            label_en: 'Default Upload Directory',
            placeholder: 'Đường dẫn hợp lệ bắt đầu bằng /, không có ký tự đặc biệt, mặc định là thư mục gốc',
            placeholder_en: 'Valid path starting with /, no special chars. Default: root',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultUploadNameType',
            label: 'Cách đặt tên mặc định',
            label_en: 'Default Naming',
            type: 'select',
            options: [
                { label: 'Mặc định', value: 'default', label_en: 'Default' },
                { label: 'Chỉ tiền tố', value: 'index', label_en: 'Prefix Only' },
                { label: 'Chỉ tên gốc', value: 'origin', label_en: 'Original Name' },
                { label: 'Liên kết ngắn', value: 'short', label_en: 'Short Link' },
            ],
            placeholder: 'default',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultConvertToWebp',
            label: 'Chuyển đổi WebP mặc định',
            label_en: 'Default Convert to WebP',
            type: 'boolean',
            default: false,
            tooltip: 'Chuyển đổi ảnh sang định dạng WebP trước khi tải lên để giảm kích thước tệp',
            tooltip_en: 'Convert images to WebP before upload to reduce file size',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultCustomerCompress',
            label: 'Bật nén mặc định',
            label_en: 'Default Compression',
            type: 'boolean',
            default: true,
            tooltip: 'Nén cục bộ trước khi tải lên, chỉ áp dụng cho tệp ảnh',
            tooltip_en: 'Compress locally before upload, only for images',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultCompressBar',
            label: 'Ngưỡng nén mặc định',
            label_en: 'Default Compress Threshold',
            placeholder: '5',
            tooltip: 'Tự động nén khi ảnh vượt quá kích thước này (MB), phạm vi 1-20',
            tooltip_en: 'Auto-compress when image exceeds this size (MB), range 1-20',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'defaultCompressQuality',
            label: 'Kỳ vọng nén mặc định',
            label_en: 'Default Compress Target',
            placeholder: '4',
            tooltip: 'Kích thước ảnh mong muốn sau khi nén (MB), phạm vi 0.5 đến ngưỡng',
            tooltip_en: 'Target image size after compression (MB), range 0.5 to threshold',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'loginBkImg',
            label: 'Ảnh nền trang đăng nhập',
            label_en: 'Login Background',
            tooltip: '1. Nhập "bing" để dùng hình nền Bing xoay vòng <br/> 2. Nhập ["url1","url2"] để dùng nhiều ảnh xoay vòng <br/> 3. Nhập ["url"] để dùng một ảnh',
            tooltip_en: '1. Enter "bing" for Bing wallpaper rotation <br/> 2. Enter ["url1","url2"] for multiple images <br/> 3. Enter ["url"] for a single image',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'uploadBkImg',
            label: 'Ảnh nền trang tải lên',
            label_en: 'Upload Background',
            tooltip: '1. Nhập "bing" để dùng hình nền Bing xoay vòng <br/> 2. Nhập ["url1","url2"] để dùng nhiều ảnh xoay vòng <br/> 3. Nhập ["url"] để dùng một ảnh',
            tooltip_en: '1. Enter "bing" for Bing wallpaper rotation <br/> 2. Enter ["url1","url2"] for multiple images <br/> 3. Enter ["url"] for a single image',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'footerLink',
            label: 'Liên kết chân trang',
            label_en: 'Footer Portal Link',
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        {
            id: 'disableFooter',
            label: 'Ẩn chân trang',
            label_en: 'Hide Footer',
            type: 'boolean',
            default: false,
            category: 'Cài đặt phía client',
            category_en: 'Client Settings',
        },
        // Cài đặt phía quản trị
        {
            id: 'adminLoginBkImg',
            label: 'Ảnh nền trang đăng nhập',
            label_en: 'Login Background',
            tooltip: '1. Nhập "bing" để dùng hình nền Bing xoay vòng <br/> 2. Nhập ["url1","url2"] để dùng nhiều ảnh xoay vòng <br/> 3. Nhập ["url"] để dùng một ảnh',
            tooltip_en: '1. Enter "bing" for Bing wallpaper rotation <br/> 2. Enter ["url1","url2"] for multiple images <br/> 3. Enter ["url"] for a single image',
            category: 'Cài đặt phía quản trị',
            category_en: 'Admin Settings',
        },
        {
            id: 'adminBkImg',
            label: 'Ảnh nền trang quản lý',
            label_en: 'Admin Background',
            tooltip: '1. Nhập "bing" để dùng hình nền Bing xoay vòng <br/> 2. Nhập ["url1","url2"] để dùng nhiều ảnh xoay vòng <br/> 3. Nhập ["url"] để dùng một ảnh',
            tooltip_en: '1. Enter "bing" for Bing wallpaper rotation <br/> 2. Enter ["url1","url2"] for multiple images <br/> 3. Enter ["url"] for a single image',
            category: 'Cài đặt phía quản trị',
            category_en: 'Admin Settings',
        },
    )

    const userConfig = env.USER_CONFIG
    if (userConfig) {
        try {
            const parsedConfig = JSON.parse(userConfig)
            if (typeof parsedConfig === 'object' && parsedConfig !== null) {
                // 搜索config中的id，如果存在则更新
                for (let i = 0; i < config.length; i++) {
                    const id = config[i].id
                    if (Object.prototype.hasOwnProperty.call(parsedConfig, id)) {
                        config[i].value = parsedConfig[id]
                    }
                }
            }
        } catch (error) {
            // do nothing
        }
    }

    // 用KV中的设置覆盖默认设置
    for (let i = 0; i < settingsKV.config?.length; i++) {
        const item = settingsKV.config[i]
        const index = config.findIndex(x => x.id === item.id)
        if (index !== -1) {
            config[index].value = item.value
        }
    }

    return settings
}

/**
 * 处理公告内容及其刷新状态。
 * 公告内容变化或管理员主动刷新时生成新版本；否则沿用旧版本，
 * 确保修改标题、背景等无关设置不会让公告重复弹出。
 */
function processAnnouncementInfo(settings, previousSettings) {
    const previousAnnouncement = Array.isArray(previousSettings.config)
        ? previousSettings.config.find(item => item?.id === 'announcement')?.value ?? ''
        : ''
    const nextAnnouncement = Array.isArray(settings.config)
        ? settings.config.find(item => item?.id === 'announcement')?.value ?? ''
        : ''
    const shouldRefreshAnnouncement =
        previousAnnouncement !== nextAnnouncement || settings.refreshAnnouncement === true

    // 该字段只是前端发来的单次操作指令，不应进入持久化配置。
    delete settings.refreshAnnouncement

    if (shouldRefreshAnnouncement) {
        settings.announcementRefreshAt = Date.now()
    } else if (previousSettings.announcementRefreshAt) {
        settings.announcementRefreshAt = previousSettings.announcementRefreshAt
    } else {
        delete settings.announcementRefreshAt
    }

    return settings
}
