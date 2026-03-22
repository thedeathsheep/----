import json
import os
from pathlib import Path

class StoryExtractor:
    def __init__(self):
        self.datatype_names = {
            'txt_pb': '[旁白]',
            'txt_DI': '[对话]',
            'txt_DI2': '[对话]',
            'txt_\t DI': '[对话]',
            'txt_IM': '[内心独白]',
            'txt_IC': '[其他角色]',
            'type:selectBC': '[分支选择]'
        }
        self.branch_count = 0
        
    def format_text(self, node, indent_level=0):
        """格式化单个节点的文本"""
        indent = "  " * indent_level
        text = node.get('txtvalue', '').strip()
        datatype = node.get('datatype', '')
        type_label = self.datatype_names.get(datatype, '')
        
        # 分支选择特殊处理
        if datatype == 'type:selectBC':
            if text:
                # 如果有文本，显示为选择提示
                return f"\n{indent}{'='*50}\n{indent}[分支选择点: {text}]\n{indent}{'='*50}\n"
            else:
                # 如果没有文本，只显示分支标记
                return f"\n{indent}{'='*50}\n{indent}[分支选择点]\n{indent}{'='*50}\n"
        
        # 空文本不显示
        if not text:
            return ""
        
        # 其他文本
        if type_label:
            return f"{indent}{type_label} {text}\n"
        else:
            return f"{indent}{text}\n"
    
    def extract_node(self, node, indent_level=0, branch_path=""):
        """递归提取节点内容"""
        result = []
        
        # 添加当前节点内容
        formatted = self.format_text(node, indent_level)
        if formatted:
            result.append(formatted)
        
        # 处理子节点
        children = node.get('child', [])
        
        if not children:
            return ''.join(result)
        
        # 如果只有一个子节点，直接继续
        if len(children) == 1:
            result.append(self.extract_node(children[0], indent_level, branch_path))
        else:
            # 多个子节点表示分支
            self.branch_count += 1
            indent = "  " * indent_level
            
            for idx, child in enumerate(children, 1):
                child_text = child.get('txtvalue', '').strip()
                
                # 分支标题
                result.append(f"\n{indent}┌─ 【选项 {idx}】 {child_text[:50]}...\n")
                result.append(f"{indent}│\n")
                
                # 分支内容
                branch_content = self.extract_node(child, indent_level + 1, f"{branch_path}.{idx}")
                result.append(branch_content)
                
                result.append(f"{indent}└─ [选项 {idx} 结束]\n\n")
        
        return ''.join(result)
    
    def extract_story(self, json_file):
        """提取单个JSON文件的故事"""
        try:
            with open(json_file, 'r', encoding='utf-8-sig') as f:
                data = json.load(f)
            
            self.branch_count = 0
            
            if not data:
                return "（空文件）"
            
            # 处理根节点数组
            result = []
            for root_node in data:
                result.append(self.extract_node(root_node))
            
            return ''.join(result)
            
        except Exception as e:
            return f"错误：无法处理文件 {json_file}\n{str(e)}"
    
    def process_all_files(self, output_dir="output"):
        """处理所有JSON文件"""
        # 创建输出目录
        Path(output_dir).mkdir(exist_ok=True)
        
        # 查找所有JSON文件
        json_files = sorted(Path('.').glob('卡塔西斯*.json'))
        
        if not json_files:
            print("未找到任何JSON文件！")
            return
        
        print(f"找到 {len(json_files)} 个JSON文件")
        print("="*60)
        
        # 生成总目录
        catalog = ["卡塔西斯 - 完整剧情目录\n", "="*60, "\n\n"]
        
        # 处理每个文件
        for json_file in json_files:
            filename = json_file.stem
            print(f"正在处理: {filename}")
            
            # 提取故事
            story_content = self.extract_story(json_file)
            
            # 保存到单独的文本文件
            output_file = Path(output_dir) / f"{filename}.txt"
            with open(output_file, 'w', encoding='utf-8') as f:
                f.write(f"{'='*60}\n")
                f.write(f"{filename}\n")
                f.write(f"{'='*60}\n\n")
                f.write(story_content)
                f.write(f"\n\n{'='*60}\n")
                f.write(f"分支点数量: {self.branch_count}\n")
            
            print(f"  >> 已保存到: {output_file}")
            print(f"  >> 分支点数量: {self.branch_count}")
            
            # 添加到目录
            catalog.append(f"【{filename}】\n")
            catalog.append(f"  文件: {output_file}\n")
            catalog.append(f"  分支点: {self.branch_count}\n\n")
        
        # 保存总目录
        catalog_file = Path(output_dir) / "00_目录.txt"
        with open(catalog_file, 'w', encoding='utf-8') as f:
            f.writelines(catalog)
        
        print("\n" + "="*60)
        print(f">> 全部完成！所有文件已保存到 '{output_dir}' 目录")
        print(f">> 查看 '{catalog_file}' 获取完整目录")
        
    def generate_merged_file(self, output_dir="output"):
        """生成合并版本的完整剧情"""
        json_files = sorted(Path('.').glob('卡塔西斯*.json'))
        
        merged_file = Path(output_dir) / "完整剧情_合并版.txt"
        
        with open(merged_file, 'w', encoding='utf-8') as f:
            f.write("卡塔西斯 - 完整剧情（合并版）\n")
            f.write("="*60 + "\n\n")
            
            for json_file in json_files:
                filename = json_file.stem
                f.write(f"\n\n{'#'*60}\n")
                f.write(f"# {filename}\n")
                f.write(f"{'#'*60}\n\n")
                
                story_content = self.extract_story(json_file)
                f.write(story_content)
        
        print(f">> 合并版已保存到: {merged_file}")


def main():
    print("卡塔西斯 JSON 剧本提取工具")
    print("="*60)
    
    extractor = StoryExtractor()
    
    # 处理所有文件
    extractor.process_all_files()
    
    # 生成合并版
    print("\n正在生成合并版...")
    extractor.generate_merged_file()
    
    print("\n提取完成！")

if __name__ == "__main__":
    main()

