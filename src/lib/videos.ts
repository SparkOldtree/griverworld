import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export type VideoPlatform = 'bilibili' | 'youtube' | 'xiaoyuzhoufm';

export interface VideoFrontmatter {
  title: string;
  date: string;
  platform: VideoPlatform;
  bvid?: string;
  youtubeId?: string;
  episodeId?: string;
  cover?: string;
  duration?: string;
  tags?: string[];
  summary?: string;
}

export interface Video {
  slug: string;
  frontmatter: VideoFrontmatter;
  content: string;
}

const videosDirectory = path.join(process.cwd(), 'content/videos');

export function getAllVideos(): Video[] {
  if (!fs.existsSync(videosDirectory)) {
    return [];
  }

  const fileNames = fs.readdirSync(videosDirectory);

  const videos = fileNames
    .filter((fileName) => fileName.endsWith('.md'))
    .map((fileName) => {
      const slug = fileName.replace(/\.md$/, '');
      const fullPath = path.join(videosDirectory, fileName);
      const fileContents = fs.readFileSync(fullPath, 'utf8');
      const { data, content } = matter(fileContents);

      return {
        slug,
        frontmatter: data as VideoFrontmatter,
        content,
      };
    })
    .sort((a, b) => {
      const dateA = new Date(a.frontmatter.date).getTime();
      const dateB = new Date(b.frontmatter.date).getTime();
      return dateB - dateA;
    });

  return videos;
}

export function getVideoBySlug(slug: string): Video | null {
  const fullPath = path.join(videosDirectory, `${slug}.md`);

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  const fileContents = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(fileContents);

  return {
    slug,
    frontmatter: data as VideoFrontmatter,
    content,
  };
}

/** 相关视频：按共同标签数量排序（相同时按发布时间从新到旧），取前 limit 个 */
export function getRelatedVideos(slug: string, limit = 5): Video[] {
  const current = getVideoBySlug(slug);
  const currentTags = new Set(current?.frontmatter.tags ?? []);

  const related = getAllVideos()
    .filter((video) => video.slug !== slug)
    .map((video) => ({
      video,
      sharedTags: (video.frontmatter.tags ?? []).filter((tag) => currentTags.has(tag)).length,
    }))
    .sort(
      (a, b) =>
        b.sharedTags - a.sharedTags ||
        new Date(b.video.frontmatter.date).getTime() -
          new Date(a.video.frontmatter.date).getTime(),
    )
    .slice(0, limit)
    .map((item) => item.video);

  return related;
}
